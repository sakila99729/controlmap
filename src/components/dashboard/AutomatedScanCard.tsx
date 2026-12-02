import React from 'react';
import { Target, Activity } from 'lucide-react';

export default function AutomatedScanCard() {
  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden h-full">
      <div className="p-5 border-b border-gray-200">
        <h3 className="text-lg font-semibold text-gray-900">Automated Scan</h3>
      </div>
      <div className="p-5 flex flex-col gap-6">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between p-4 bg-gray-50 rounded-lg border border-gray-100">
          <div className="flex items-center gap-4 mb-4 xl:mb-0">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600 flex-shrink-0">
              <Activity className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-medium text-gray-900">Backup Radar</h4>
              <p className="text-sm text-gray-500">Automate Evidence. Accelerate Audit-Readiness.</p>
            </div>
          </div>
          <button className="whitespace-nowrap px-4 py-2 bg-blue-50 text-blue-600 text-sm font-medium rounded-md hover:bg-blue-100 transition-colors border border-blue-200">
            Learn More
          </button>
        </div>
        
        <div className="flex flex-col items-center justify-center py-8 text-center flex-1">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Target className="w-8 h-8 text-gray-400" />
          </div>
          <p className="text-gray-500 font-medium">Automated scan results will show here</p>
        </div>
      </div>
    </div>
  );
}
