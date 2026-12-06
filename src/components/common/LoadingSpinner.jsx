export default function LoadingSpinner({ label = 'Loading' }) {
  return <div className="route-loading" role="status"><span className="spinner" />{label}</div>
}