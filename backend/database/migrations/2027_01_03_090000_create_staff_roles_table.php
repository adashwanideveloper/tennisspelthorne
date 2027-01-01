<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/** Roles for the users of the Admin Panel. */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('staff_roles', function (Blueprint $table) {
            $table->id();
            $table->string('name', 60)->unique();
            $table->json('permissions');
            // Access to everything, also to the users and roles.
            $table->boolean('is_full')->default(false);
            $table->timestamps();
        });

        // Only for users with the role "admin". Without a role here they can log in, but see nothing.
        Schema::table('users', fn (Blueprint $table) => $table->unsignedBigInteger('staff_role_id')->nullable()->index());

        // The Admins there are keep their access. A new database gets this role together with its first Admin.
        // (Written without bindings, because data:mysql reads the migrations without a MySQL server.)
        if (DB::table('users')->whereRaw("role = 'admin'")->exists()) {
            $id = DB::table('staff_roles')->insertGetId(['name' => 'Admin', 'permissions' => '{}', 'is_full' => true, 'created_at' => now(), 'updated_at' => now()]);
            DB::table('users')->where('role', 'admin')->update(['staff_role_id' => $id]);
        }
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['staff_role_id']);
            $table->dropColumn('staff_role_id');
        });
        Schema::dropIfExists('staff_roles');
    }
};
