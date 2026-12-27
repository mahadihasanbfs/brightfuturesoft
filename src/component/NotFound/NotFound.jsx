import React from 'react';
import { Link } from 'react-router-dom';

const QUICK_LINKS = [
    { label: 'Services', description: 'What we build for clients', to: '/service' },
    { label: 'Projects', description: 'Recent work and case studies', to: '/all_project' },
    { label: 'Contact', description: 'Talk to our team', to: '/contacts' },
];

const NotFound = () => {
    return (
        <section className="nf work-bg px-4 py-20 sm:px-6 lg:px-8 lg:py-28" aria-labelledby="nf-heading">
            <span className="nf-code" aria-hidden="true">404</span>
            <div className="relative mx-auto max-w-7xl">
                <span className="site-eyebrow">Error 404</span>
                <h1 id="nf-heading" className="nf-title">
                    This page <span>could not be found</span>
                </h1>
                <p className="nf-text">
                    The link may be broken or the page may have moved. Check the address, or continue to one of the
                    sections below.
                </p>
                <div className="nf-actions">
                    <Link to="/" className="hero-primary-btn">Back to homepage</Link>
                    <button type="button" onClick={() => window.history.back()} className="hero-secondary-btn">
                        Go back
                    </button>
                </div>

                <ul className="nf-links">
                    {QUICK_LINKS.map(({ label, description, to }) => (
                        <li key={to}>
                            <Link to={to} className="nf-link">
                                <strong>{label}</strong>
                                <span>{description}</span>
                                <em>Open <span aria-hidden="true" style={{ display: 'inline', margin: 0, color: 'inherit' }}>↗</span></em>
                            </Link>
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default NotFound;
