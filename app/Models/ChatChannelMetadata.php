<?php

declare(strict_types=1);

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Musonza\Chat\Models\Conversation;

/**
 * @property-read int $id
 * @property int|null $conversation_id
 * @property int|null $department_id
 * @property string $slug
 * @property string $name
 * @property string|null $description
 * @property bool $is_read_only
 * @property-read Conversation|null $conversation
 * @property-read Department|null $department
 */
class ChatChannelMetadata extends Model
{
    use HasFactory;

    protected $table = 'chat_channel_metadata';

    protected $fillable = [
        'conversation_id',
        'department_id',
        'slug',
        'name',
        'description',
        'is_read_only',
    ];

    protected $casts = [
        'is_read_only' => 'boolean',
    ];

    /**
     * @return BelongsTo<Conversation, $this>
     */
    public function conversation(): BelongsTo
    {
        return $this->belongsTo(Conversation::class, 'conversation_id');
    }

    /**
     * @return BelongsTo<Department, $this>
     */
    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class, 'department_id');
    }
}
