export default function RecentActivityCard() {
  const activities = [
    { id: 1, text: "System generated gap assessment for SOC 2", time: "2 hours ago", type: "system" },
    { id: 2, text: "Admin added a new user to the compliance team", time: "5 hours ago", type: "user" },
    { id: 3, text: "Weekly automated scan completed with 3 findings", time: "1 day ago", type: "scan" },
    { id: 4, text: "Control framework ISO 27001 was activated", time: "2 days ago", type: "system" }
  ];

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-5 shadow-sm col-span-full">
      <div className="flex justify-between items-center mb-4">
        <h3 className="font-semibold text-gray-800">Recent Activity</h3>
        <button className="text-sm text-indigo-600 hover:text-indigo-700 font-medium">View All</button>
      </div>
      
      <div className="space-y-4">
        {activities.map((activity) => (
          <div key={activity.id} className="flex gap-4">
            <div className="mt-1 flex-shrink-0 w-2 h-2 rounded-full bg-indigo-500"></div>
            <div>
              <p className="text-sm text-gray-800">{activity.text}</p>
              <span className="text-xs text-gray-500">{activity.time}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
