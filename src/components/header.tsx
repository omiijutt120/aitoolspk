'use client';
import Image from 'next/image';
import Link from 'next/link';
import { Search, Menu, X, ArrowUpRight, MessageCircle, ChevronDown } from 'lucide-react';
import { useRef, useState, useEffect } from 'react';
import { GENERIC_WHATSAPP_URL } from '@/lib/commerce.mjs';
export function Header() {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const search = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const shortcut = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); search.current?.focus();
      }
    };
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);
  useEffect(() => {
    if (open) { dialog.current?.showModal(); document.body.style.overflow = 'hidden'; }
    else { dialog.current?.close(); document.body.style.overflow = ''; }
    return () => { document.body.style.overflow = ''; };
  }, [open]);
  const close = () => { setOpen(false); trigger.current?.focus(); };
  const links = [['Home','/'],['Products','/tools/'],['Categories','/categories/'],['Blog','/blog/'],['About','/about/'],['FAQs','/faq/'],['Contact','/contact/']];
  return (
    <header className="header">
      <div className="container header-inner">
        <Link href="/" className="brand" aria-label="Ai Tools PK home">
          <Image src="/brand/symbol-small.webp" alt="Ai Tools PK logo" width={40} height={40} sizes="40px" priority />
          <span className="brand-copy"><b>Ai Tools PK</b><small>Your Premium AI Tools Store</small></span>
        </Link>
        <nav aria-label="Main navigation" className="desktop-nav">
          {links.map(([label,href]) => <Link key={href} href={href} prefetch={false}>{label}{label === 'Products' || label === 'Categories' ? <ChevronDown size={12}/> : null}</Link>)}
        </nav>
        <form className="header-search" action="/tools/" role="search">
          <Search size={17} aria-hidden="true" />
          <label htmlFor="site-search" className="sr-only">Search the complete catalog</label>
          <input ref={search} id="site-search" name="q" placeholder="Search for AI tools..." autoComplete="off" />
          <button type="submit" aria-label="Search catalog"><ArrowUpRight size={16}/></button>
        </form>
        <div className="header-actions">
          <a href={GENERIC_WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="button small desktop-contact"><MessageCircle size={15}/> Get Started <ArrowUpRight size={14}/></a>
          <button ref={trigger} className="icon-button menu-toggle" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={22}/></button>
        </div>
      </div>
      <dialog ref={dialog} className="nav-dialog" onCancel={close} onClick={e => { if(e.target === e.currentTarget) close(); }}>
        <div className="nav-panel">
          <div className="flex items-center justify-between"><span className="eyebrow">Ai Tools PK</span><button onClick={close} className="icon-button" aria-label="Close navigation"><X/></button></div>
          <nav aria-label="Mobile navigation">{links.map(([label,href]) => <Link onClick={close} key={href} href={href}>{label}<ArrowUpRight size={18}/></Link>)}</nav>
          <a className="button" href={GENERIC_WHATSAPP_URL} target="_blank" rel="noopener noreferrer">Get Started <ArrowUpRight size={16}/></a>
        </div>
      </dialog>
    </header>
  );
}
