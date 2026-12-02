"use client";

import LoginForm from "@/components/auth/LoginForm";
import SocialLogins from "@/components/auth/SocialLogins";
import AuthHero from "@/components/auth/AuthHero";
import AuthFooter from "@/components/auth/AuthFooter";
import { AuthProvider } from "@/context/AuthContext";

export default function Home() {
  return (
    <AuthProvider>
      <main className="min-h-screen flex flex-col md:flex-row bg-gray-50">
        {/* Left Side Hero */}
        <AuthHero />

        {/* Right Side Login Form */}
        <div className="flex flex-col justify-center items-center p-6 md:p-12 w-full md:w-1/2 min-h-screen">
          {/* Card */}
          <div className="bg-white rounded-xl shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-gray-100 p-8 sm:p-10 max-w-md w-full space-y-8">
            <div className="space-y-2 text-center md:text-left">
              <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
                Sign in to ControlMap
              </h2>
              <p className="text-sm text-gray-500 font-medium">
                Login using email address
              </p>
            </div>
            <LoginForm />
            <SocialLogins />
          </div>
          <AuthFooter />
        </div>
      </main>
    </AuthProvider>
  );
}
