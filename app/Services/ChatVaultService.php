<?php

declare(strict_types=1);

namespace App\Services;

use App\Models\ChatAttachment;
use App\Models\ChatPinnedMessage;
use App\Models\User;
use Musonza\Chat\Models\Conversation;

class ChatVaultService
{
    /**
     * Get Telegram Vault data (Media, Files, Links, Members).
     */
    public function getVaultData(User $user, Conversation $conversation): array
    {
        // 1. Media
        $media = ChatAttachment::where('conversation_id', $conversation->id)
            ->where('category', 'media')
            ->orderBy('id', 'desc')
            ->limit(50)
            ->get()
            ->map(fn ($m) => [
                'id' => $m->id,
                'file_name' => $m->file_name,
                'file_size' => $m->file_size,
                'url' => route('chat.attachments.download', $m->id),
                'created_at' => $m->created_at->format('M d, Y'),
            ]);

        // 2. Documents
        $files = ChatAttachment::where('conversation_id', $conversation->id)
            ->where('category', 'document')
            ->orderBy('id', 'desc')
            ->limit(50)
            ->get()
            ->map(fn ($f) => [
                'id' => $f->id,
                'file_name' => $f->file_name,
                'file_size' => $f->file_size,
                'mime_type' => $f->mime_type,
                'url' => route('chat.attachments.download', $f->id),
                'created_at' => $f->created_at->format('M d, Y'),
            ]);

        // 3. Members roster
        $members = $conversation->participants()
            ->with(['messageable' => function ($q) {
                $q->with('employee.department');
            }])
            ->get()
            ->map(function ($p) {
                /** @var User|null $u */
                $u = $p->messageable;

                return [
                    'id' => $u?->id ?? 0,
                    'name' => $u?->name ?? 'Colleague',
                    'role' => $u?->role ?? 'Employee',
                    'position' => $u?->employee?->position ?? 'Staff Member',
                    'department' => $u?->employee?->department?->name ?? 'Elhadar Staff',
                    'phone' => $u?->phone ?? '—',
                    'email' => $u?->email ?? '—',
                    'initials' => strtoupper(substr($u?->name ?? '??', 0, 2)),
                    'profile_photo_url' => $u?->profile_photo_url,
                ];
            });

        // 4. Current pinned message
        $pinned = ChatPinnedMessage::where('conversation_id', $conversation->id)
            ->with(['message.participation.messageable', 'pinner'])
            ->first();

        $pinnedData = null;
        if ($pinned && $pinned->message) {
            /** @var User|null $pinnedSender */
            $pinnedSender = $pinned->message->participation?->messageable;
            $pinnedData = [
                'id' => $pinned->id,
                'message_id' => $pinned->message_id,
                'body' => $pinned->message->body,
                'sender_name' => $pinnedSender?->name ?? 'Colleague',
                'pinned_by_name' => $pinned->pinner?->name ?? 'HR',
                'pinned_at' => $pinned->pinned_at?->format('M d, g:i A') ?? '',
            ];
        }

        return [
            'media' => $media,
            'files' => $files,
            'members' => $members,
            'pinned' => $pinnedData,
        ];
    }
}
