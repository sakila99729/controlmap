"use client";

interface OrgChartProps {
  organization: any; // TODO: replace with proper type when available
}

export default function OrgChart({ organization }: OrgChartProps) {
  return (
    <div className="mt-8 p-4 border rounded bg-white shadow">
      <h3 className="text-lg font-medium mb-2">
        {organization?.name ?? "Organization"}
      </h3>
      <pre className="text-sm whitespace-pre-wrap">
        {JSON.stringify(organization, null, 2)}
      </pre>
    </div>
  );
}
