"use client";

import useOrganizations from '@/hooks/useOrganizations';

export default function OrganizationList({ onSelect }: { onSelect?: (org: any) => void }) {
  const { organizations, isLoading, error } = useOrganizations({ autoFetch: true });

  if (isLoading) {
    return <div className="text-gray-600">Loading organizations...</div>;
  }

  if (error) {
    return <div className="text-red-600">Error: {error}</div>;
  }

  if (!organizations || organizations.length === 0) {
    return <div className="text-gray-600">No organizations found.</div>;
  }

  return (
    <div className="mt-8 w-full max-w-4xl mx-auto">
      <h2 className="text-xl font-semibold mb-4 text-gray-800">Organizations</h2>
      <p className="text-sm text-gray-600 mb-2">{organizations.length} organization(s) found.</p>
      <ul className="space-y-2">
        {organizations.map((org) => (
          <li
            key={org.id}
            className="p-4 border rounded bg-white shadow-sm flex justify-between items-center cursor-pointer"
            onClick={() => onSelect?.(org)}
          >
            <div>
              <p className="font-medium text-gray-900">{org.name}</p>
              <p className="text-sm text-gray-500">{org.url_connection_name}</p>
            </div>
            <span className="text-sm text-gray-400">{org.status}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
