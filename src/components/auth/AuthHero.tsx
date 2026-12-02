import React from 'react';

export default function AuthHero() {
  return (
    <div className="relative hidden md:flex flex-col justify-between p-12 bg-gradient-to-br from-indigo-950 to-purple-950 text-white overflow-hidden w-1/2 h-full min-h-screen">
      {/* Background pattern */}
      <div className="absolute inset-0 opacity-20 pointer-events-none" aria-hidden="true" style={{
        backgroundImage: `radial-gradient(circle at 2px 2px, rgba(255, 255, 255, 0.4) 1px, transparent 0)`,
        backgroundSize: '32px 32px'
      }}></div>
      
      {/* Abstract blur blobs */}
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-[30rem] h-[30rem] rounded-full bg-purple-600 opacity-20 blur-3xl pointer-events-none" aria-hidden="true"></div>
      <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-[30rem] h-[30rem] rounded-full bg-indigo-600 opacity-20 blur-3xl pointer-events-none" aria-hidden="true"></div>
      
      <div className="relative z-10 flex flex-col justify-center h-full">
        <div className="mb-12">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-indigo-600 rounded-xl shadow-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
              </svg>
            </div>
            <span className="text-2xl font-bold tracking-tight">ControlMap</span>
          </div>
        </div>
        
        <div className="space-y-6">
          <h1 className="text-5xl lg:text-6xl font-extrabold leading-tight tracking-tight text-white drop-shadow-sm">
            Cybersecurity <br/> Compliance Platform
          </h1>
          <p className="text-lg lg:text-xl text-indigo-100/90 max-w-xl leading-relaxed">
            Automate, integrate and manage end-to-end cybersecurity compliance, risks, evidence, audits, and operations in a single holistic platform.
          </p>
        </div>
      </div>
      

    </div>
  );
}
