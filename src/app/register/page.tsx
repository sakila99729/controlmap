"use client";

import React from "react";
import AuthHero from "@/components/auth/AuthHero";
import AuthFooter from "@/components/auth/AuthFooter";
import RegisterForm from "@/components/auth/RegisterForm";
import { AuthProvider } from "@/context/AuthContext";

export default function RegisterPage() {
  return (
    <AuthProvider>
      <main className="min-h-screen flex flex-col md:flex-row bg-gray-50">
        {/* Left Side Hero Banner */}
        <AuthHero />

        {/* Right Side Registration Form */}
        <div className="flex flex-col justify-center items-center p-6 md:p-12 w-full md:w-1/2 min-h-screen">
          <div className="bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 p-8 sm:p-10 max-w-lg w-full space-y-6">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                Create your account
              </h2>
              <p className="text-sm text-gray-500 font-medium">
                Select your organization branch to get started with ControlMap
              </p>
            </div>

            <RegisterForm />
          </div>

          <AuthFooter />
        </div>
      </main>
    </AuthProvider>
  );
}
