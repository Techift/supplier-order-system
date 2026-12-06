import { Boxes } from 'lucide-react'
import { Link } from 'react-router-dom'

export default function AuthLayout({ children, title, detail }) {
  return <main className="auth-page"><Link to="/" className="auth-brand"><span className="brand-mark"><Boxes size={21} /></span><span><strong>Northstar</strong><small>SUPPLIER OPERATIONS</small></span></Link><section className="auth-panel"><p className="eyebrow">SUPPLIER OPERATIONS</p><h1>{title}</h1><p className="auth-detail">{detail}</p>{children}</section><p className="auth-legal">Secure procurement workspace · © {new Date().getFullYear()} Northstar</p></main>
}