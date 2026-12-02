import Link from 'next/link';

export default function AuthFooter() {
  return (
    <div className="mt-8 flex justify-center space-x-6 text-sm text-gray-500">
      <Link href="#" className="hover:text-gray-900 transition-colors">
        Terms of Service
      </Link>
      <Link href="#" className="hover:text-gray-900 transition-colors">
        Privacy Policy
      </Link>
    </div>
  );
}
