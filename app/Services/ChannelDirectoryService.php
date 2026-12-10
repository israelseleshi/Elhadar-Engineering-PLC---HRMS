<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\ChatChannelMetadata;
use App\Models\Employee;
use App\Models\User;
use Musonza\Chat\Models\Conversation;
use Musonza\Chat\Models\MessageNotification;

class ChannelDirectoryService
{
    /**
     * Get all channels accessible to the user with unread counts and latest messages.
     */
    public function getAccessibleChannels(User $user): array
    {
        $employee = $user->employee;
        if (! $employee || $employee->status === 'Separated') {
            return [];
        }

        $query = ChatChannelMetadata::with(['conversation.last_message.participation.messageable', 'department']);

        // Only SysAdmin maintains global visibility for system maintenance.
        // All staff (including HRAdmin and Managers) are strictly isolated to their own department + company-wide room for privacy.
        if ($user->role !== 'SysAdmin') {
            $query->where(function ($q) use ($employee) {
                $q->where('department_id', $employee->department_id)
                    ->orWhereNull('department_id');
            });
        }

        $channels = $query->orderByRaw('department_id IS NULL DESC')->get();

        return $channels->map(function ($meta) use ($user) {
            $conv = $meta->conversation;
            if (! $conv) {
                return null;
            }

            // Unread count for current user
            $unreadCount = MessageNotification::where('conversation_id', $conv->id)
                ->where('messageable_id', $user->id)
                ->where('is_seen', 0)
                ->count();

            // Total participants count
            $memberCount = $conv->participants()->count();

            $lastMsg = $conv->last_message;
            $lastMsgData = null;
            if ($lastMsg) {
                /** @var User|null $lastSender */
                $lastSender = $lastMsg->participation?->messageable;
                $lastMsgData = [
                    'body' => $lastMsg->body,
                    'type' => $lastMsg->type,
                    'created_at' => $lastMsg->created_at?->diffForHumans() ?? '',
                    'sender_name' => $lastSender?->name ?? 'System',
                ];
            }

            return [
                'id' => $conv->id,
                'slug' => $meta->slug,
                'name' => $meta->name,
                'description' => $meta->description,
                'department_id' => $meta->department_id,
                'department_name' => $meta->department?->name ?? 'Company-Wide',
                'is_read_only' => (bool) $meta->is_read_only,
                'is_all_company' => $meta->department_id === null,
                'member_count' => $memberCount,
                'unread_count' => $unreadCount,
                'last_message' => $lastMsgData,
            ];
        })->filter()->values()->all();
    }

    /**
     * Get all active direct (1-to-1) conversations for the current user.
     */
    public function getDirectConversations(User $user): array
    {
        $employee = $user->employee;
        if (! $employee || $employee->status === 'Separated') {
            return [];
        }

        $conversations = Conversation::where('direct_message', 1)
            ->whereHas('participants', function ($q) use ($user) {
                $q->where('messageable_id', $user->id)
                    ->where('messageable_type', $user->getMorphClass());
            })
            ->with([
                'participants.messageable.employee.department',
                'last_message.participation.messageable',
            ])
            ->orderBy('updated_at', 'desc')
            ->get();

        return $conversations->map(fn ($conv) => $this->formatDirectConversation($user, $conv))
            ->filter()
            ->values()
            ->all();
    }

    /**
     * Format a direct conversation as a uniform channel item for frontend consumption.
     */
    public function formatDirectConversation(User $user, Conversation $conv): ?array
    {
        $conv->loadMissing([
            'participants.messageable.employee.department',
            'last_message.participation.messageable',
        ]);

        /** @var User|null $otherParticipant */
        $otherParticipant = $conv->participants
            ->first(function ($p) use ($user) {
                return (int) $p->messageable_id !== (int) $user->id;
            })?->messageable;

        if (! $otherParticipant) {
            return null;
        }

        $otherEmployee = $otherParticipant->employee;

        $unreadCount = MessageNotification::where('conversation_id', $conv->id)
            ->where('messageable_id', $user->id)
            ->where('is_seen', 0)
            ->count();

        $lastMsg = $conv->last_message;
        $lastMsgData = null;
        if ($lastMsg) {
            /** @var User|null $lastSender */
            $lastSender = $lastMsg->participation?->messageable;
            $lastMsgData = [
                'body' => $lastMsg->body,
                'type' => $lastMsg->type,
                'created_at' => $lastMsg->created_at?->diffForHumans() ?? '',
                'sender_name' => $lastSender?->name ?? 'Colleague',
            ];
        }

        return [
            'id' => $conv->id,
            'type' => 'direct',
            'slug' => 'direct-'.$conv->id,
            'name' => $otherParticipant->name,
            'description' => $otherEmployee?->position ?? 'Staff Member',
            'department_id' => $otherEmployee?->department_id,
            'department_name' => $otherEmployee?->department?->name ?? 'Elhadar Staff',
            'is_read_only' => false,
            'is_all_company' => false,
            'member_count' => 2,
            'unread_count' => $unreadCount,
            'last_message' => $lastMsgData,
            'colleague' => [
                'id' => $otherParticipant->id,
                'employee_id' => $otherEmployee?->id,
                'name' => $otherParticipant->name,
                'role' => $otherParticipant->role,
                'position' => $otherEmployee?->position ?? 'Staff Member',
                'department' => $otherEmployee?->department?->name ?? 'Elhadar Staff',
                'phone' => $otherParticipant->phone ?? '—',
                'initials' => strtoupper(substr($otherParticipant->name, 0, 2)),
                'profile_photo_url' => $otherEmployee?->profile_photo_url,
            ],
        ];
    }

    /**
     * Search colleagues across the company to initiate 1-to-1 conversations.
     */
    public function searchColleagues(User $user, string $query): array
    {
        $term = trim($query);
        if (empty($term)) {
            return [];
        }

        $employees = Employee::where('status', '!=', 'Separated')
            ->whereNotNull('user_id')
            ->where('user_id', '!=', $user->id)
            ->where(function ($q) use ($term) {
                $q->where('full_name', 'like', "%{$term}%")
                    ->orWhere('position', 'like', "%{$term}%")
                    ->orWhereHas('user', function ($uq) use ($term) {
                        $uq->where('name', 'like', "%{$term}%")
                            ->orWhere('email', 'like', "%{$term}%");
                    })
                    ->orWhereHas('department', function ($dq) use ($term) {
                        $dq->where('name', 'like', "%{$term}%");
                    });
            })
            ->with(['user', 'department'])
            ->limit(15)
            ->get();

        $colleagueUserIds = $employees->pluck('user_id')->filter()->all();

        $existingDirects = Conversation::where('direct_message', 1)
            ->whereHas('participants', function ($q) use ($user) {
                $q->where('messageable_id', $user->id)
                    ->where('messageable_type', $user->getMorphClass());
            })
            ->whereHas('participants', function ($q) use ($colleagueUserIds) {
                $q->whereIn('messageable_id', $colleagueUserIds);
            })
            ->with('participants')
            ->get();

        $conversationByUserId = [];
        foreach ($existingDirects as $c) {
            foreach ($c->participants as $p) {
                if ((int) $p->messageable_id !== (int) $user->id) {
                    $conversationByUserId[$p->messageable_id] = $c->id;
                }
            }
        }

        return $employees->map(function ($emp) use ($conversationByUserId) {
            $u = $emp->user;
            $userId = $u ? $u->id : $emp->user_id;
            $convId = $conversationByUserId[$userId] ?? null;

            return [
                'id' => $userId,
                'employee_id' => $emp->id,
                'name' => $u?->name ?? $emp->full_name,
                'role' => $u?->role ?? 'Employee',
                'position' => $emp->position ?? 'Staff Member',
                'department' => $emp->department?->name ?? 'Elhadar Staff',
                'phone' => $u?->phone ?? $emp->phone ?? '—',
                'initials' => strtoupper(substr($u?->name ?? $emp->full_name ?? '??', 0, 2)),
                'profile_photo_url' => $emp->profile_photo_url,
                'has_conversation' => $convId !== null,
                'conversation_id' => $convId,
            ];
        })->values()->all();
    }
}
