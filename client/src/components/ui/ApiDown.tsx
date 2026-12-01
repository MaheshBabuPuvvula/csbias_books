import { ServerCrash } from 'lucide-react';
import { Empty } from './primitives';

export function ApiDown({ error }: { error: Error }) {
  return (
    <div className="section grid min-h-[70vh] place-items-center pt-24">
      <Empty icon={<ServerCrash size={32} />} title="The library is closed for a moment" body={error.message}
        action={<button className="btn btn-gold" onClick={() => location.reload()}>Try again</button>} />
    </div>
  );
}
