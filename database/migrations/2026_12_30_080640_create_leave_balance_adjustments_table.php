<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('leave_balance_adjustments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('leave_balance_id')->constrained('leave_balances')->cascadeOnDelete();
            $table->foreignId('employee_id')->constrained('employees')->cascadeOnDelete();
            $table->unsignedSmallInteger('leave_year')->index();
            $table->decimal('old_entitled_days', 5, 1)->default(0.0);
            $table->decimal('new_entitled_days', 5, 1)->default(0.0);
            $table->decimal('old_carried_over_days', 5, 1)->default(0.0);
            $table->decimal('new_carried_over_days', 5, 1)->default(0.0);
            $table->decimal('old_taken_days', 5, 1)->default(0.0);
            $table->decimal('new_taken_days', 5, 1)->default(0.0);
            $table->decimal('old_remaining_days', 5, 1)->default(0.0);
            $table->decimal('new_remaining_days', 5, 1)->default(0.0);
            $table->string('reason', 500);
            $table->foreignId('adjusted_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index(['employee_id', 'leave_year']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('leave_balance_adjustments');
    }
};
