import './skeleton.css';
export default function Skeleton({ page = false }: { page?: boolean }) {
  return (
    <div
      className={'skeleton' + (page ? ' skeleton-page' : '')}
      role="status"
      aria-label="Loading"
      aria-busy="true"
    >
      <i />
      <div>
        {[1, 2, 3, 4].map((i) => (
          <span key={i} />
        ))}
      </div>
      <i />
      <i />
    </div>
  );
}
