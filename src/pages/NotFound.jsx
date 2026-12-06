import { Link } from 'react-router-dom'
import { Boxes } from 'lucide-react'

export default function NotFound() {
  return <main className="not-found"><Link to="/" className="landing-brand"><span className="brand-mark"><Boxes size={21} /></span><span><strong>Northstar</strong><small>SUPPLIER OPERATIONS</small></span></Link><p className="eyebrow">404 · PAGE NOT FOUND</p><h1>This page isn’t on the order.</h1><p>The address may be outdated, or the page may have moved.</p><Link className="button primary" to="/">Back to home</Link></main>
}