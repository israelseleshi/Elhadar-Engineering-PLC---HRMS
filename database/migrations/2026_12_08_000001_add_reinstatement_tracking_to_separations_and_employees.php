<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // First add a non-unique index on employee_id so MySQL can drop the unique index cleanly.
        Schema::table('separations', function (Blueprint $table) {
            $table->index('employee_id');
        });

        Schema::table('separations', function (Blueprint $table) {
            $table->dropForeign(['employee_id']);
            $table->dropUnique(['employee_id']);
        });

        Schema::table('separations', function (Blueprint $table) {
            $table->foreign('employee_id')->references('id')->on('employees')->restrictOnDelete();
            $table->string('prior_employee_status', 30)->nullable()->after('employee_id');
            $table->timestamp('reinstated_at')->nullable()->index()->after('leave_payout_amount');
            $table->string('reinstatement_type', 20)->nullable()->index()->after('reinstated_at');
            $table->date('reinstatement_effective_date')->nullable()->after('reinstatement_type');
            $table->string('reinstatement_effective_date_ec', 20)->nullable()->after('reinstatement_effective_date');
            $table->text('reinstatement_reason')->nullable()->after('reinstatement_effective_date_ec');
            $table->foreignId('reinstated_by_user_id')
                ->nullable()
                ->after('reinstatement_reason')
                ->constrained('users')
                ->nullOnDelete();
        });

        Schema::table('employees', function (Blueprint $table) {
            $table->date('rehire_date')->nullable()->after('employment_date');
            $table->string('rehire_date_ec', 20)->nullable()->after('employment_date_ec');
            $table->date('continuous_service_date')->nullable()->after('rehire_date');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('employees', function (Blueprint $table) {
            $table->dropColumn(['rehire_date', 'rehire_date_ec', 'continuous_service_date']);
        });

        Schema::table('separations', function (Blueprint $table) {
            $table->dropForeign(['reinstated_by_user_id']);
            $table->dropIndex(['reinstated_at']);
            $table->dropIndex(['reinstatement_type']);
            $table->dropColumn([
                'prior_employee_status',
                'reinstated_at',
                'reinstatement_type',
                'reinstatement_effective_date',
                'reinstatement_effective_date_ec',
                'reinstatement_reason',
                'reinstated_by_user_id',
            ]);
            $table->dropForeign(['employee_id']);
            $table->dropIndex(['employee_id']);
        });

        Schema::table('separations', function (Blueprint $table) {
            $table->unique('employee_id');
            $table->foreign('employee_id')->references('id')->on('employees')->restrictOnDelete();
        });
    }
};
