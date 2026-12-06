import React from 'react';
import { Link } from 'react-router-dom';
import { ALL_CATEGORIES } from '../constants/propertyConstants';
import './Footer.css';

function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-content">
        <div className="footer-top">
          <div className="footer-brand">
            <div className="footer-logo">
              <div className="logo-badge-sm">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                  <polyline points="9 22 9 12 15 12 15 22" />
                </svg>
              </div>
              <span className="brand-name">Rent<span className="brand-accent">Connect</span></span>
            </div>
            <p className="footer-description">
              A direct property marketplace connecting owners, renters, and buyers for shops, rooms, PGs, flats, and independent houses.
            </p>
          </div>

          <div className="footer-links-group">
            <span className="links-header">Marketplace</span>
            <ul className="links-list">
              <li><Link to="/">Home</Link></li>
              <li><Link to="/properties?type=rent">Rent Property</Link></li>
              <li><Link to="/properties?type=sale">Buy Property</Link></li>
              <li><Link to="/dashboard">Owner Dashboard</Link></li>
            </ul>
          </div>

          <div className="footer-links-group">
            <span className="links-header">Categories</span>
            <ul className="links-list">
              {ALL_CATEGORIES.map((category) => (
                <li key={category}>
                  <Link to={`/properties?category=${encodeURIComponent(category)}`}>
                    {category}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <p>&copy; {new Date().getFullYear()} RentConnect. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
