<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->string('role', 20)->index();
            $table->string('first_name', 80);
            $table->string('last_name', 80);
            // Children sign in with their Player ID, so they have no email or mobile of their own.
            $table->string('email')->nullable()->unique();
            $table->string('pending_email')->nullable();
            $table->string('mobile', 20)->nullable()->unique();
            $table->timestamp('email_verified_at')->nullable();
            // Null until the person sets one: accounts added by the Admin start without a password.
            $table->string('password')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('terms_accepted_at')->nullable();
            $table->string('terms_version', 40)->nullable();
            $table->timestamp('last_login_at')->nullable();
            $table->timestamps();
        });

        Schema::create('verification_codes', function (Blueprint $table) {
            $table->id();
            $table->string('email');
            $table->string('purpose', 20);
            $table->string('code_hash');
            $table->unsignedTinyInteger('attempts')->default(0);
            // Not timestamp: the MySQL in XAMPP would change the first one on every update and refuse the second.
            $table->dateTime('sent_at');
            $table->dateTime('expires_at');
            $table->unique(['email', 'purpose']);
        });

        Schema::create('sessions', function (Blueprint $table) {
            $table->string('id')->primary();
            $table->foreignId('user_id')->nullable()->index();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->longText('payload');
            $table->integer('last_activity')->index();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sessions');
        Schema::dropIfExists('verification_codes');
        Schema::dropIfExists('users');
    }
};
