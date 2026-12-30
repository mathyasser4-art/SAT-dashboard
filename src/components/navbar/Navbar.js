import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import logo from '../../satarea_logo.svg'
import getReportSummary from '../../api/getReportSummary.api';
import { getPendingCount } from '../../api/payments.api';
import { getOnlineCount } from '../../api/users.api';
import { getToken, onSessionChange, signOut } from '../../session';
import '../../reusable.css'
import './Navbar.css'

const Navbar = () => {
    const [pendingReportsCount, setPendingReportsCount] = useState(0);
    const [pendingPayments, setPendingPayments] = useState(0);
    const [online, setOnline] = useState(null);
    const [signedIn, setSignedIn] = useState(() => Boolean(getToken()));
    useEffect(() => onSessionChange(() => setSignedIn(Boolean(getToken()))), []);

    useEffect(() => {
        const refreshPayments = () => getPendingCount().then(setPendingPayments).catch(() => {});
        const refreshOnline = () => getOnlineCount().then(setOnline).catch(() => {});
        getReportSummary(setPendingReportsCount);
        refreshPayments();
        refreshOnline();
        const interval = setInterval(() => {
            getReportSummary(setPendingReportsCount);
            refreshPayments();
            refreshOnline();
        }, 30000);
        return () => clearInterval(interval);
    }, []);
    

    return (
        <nav>
            <div className='nav-container d-flex justify-content-space-between align-items-center'>
                <Link to={'/questionType'}>
                    <img 
                        src={logo} 
                        alt="SATAREA Admin" 
                        style={{ maxHeight: '36px', width: 'auto', objectFit: 'contain' }} 
                    />
                </Link>
                <div className='d-flex align-items-center school'>
                    <Link to={'/reportedQuestions'} className="reports-nav-item" title="Reported Questions (Revision Queue)">
                        <i className="fa fa-flag" aria-hidden="true" style={{ color: '#ef4444' }}></i>
                        {pendingReportsCount > 0 && (
                            <span className="reports-nav-badge">{pendingReportsCount}</span>
                        )}
                    </Link>
                    <Link to={'/payments'} className="reports-nav-item" title="Payments: InstaPay / Vodafone Cash screenshots to approve">
                        <i className="fa fa-money" aria-hidden="true" style={{ color: '#16a34a' }}></i>
                        {pendingPayments > 0 && (
                            <span className="reports-nav-badge">{pendingPayments}</span>
                        )}
                    </Link>
                    <Link to={'/codes'} title="Discount codes: partners' codes and the students each one brought"><i className="fa fa-tag" aria-hidden="true" style={{ color: '#16a34a' }}></i></Link>
                    <Link to={'/feedback'} title="Feedback and the homepage's Wall of Love"><i className="fa fa-heart" aria-hidden="true" style={{ color: '#f43f5e' }}></i></Link>
                    <Link to={'/notices'} title="Send a notice to the website's users"><i className="fa fa-bullhorn" aria-hidden="true"></i></Link>
                    <Link to={'/assistants'} title="Assistants: who answer the students' Ask questions"><i className="fa fa-life-ring" aria-hidden="true" style={{ color: '#0d9488' }}></i></Link>
                    <Link to={'/live'} className="reports-nav-item" title="Live: who is on the website now, and from which device">
                        <i className="fa fa-signal" aria-hidden="true" style={{ color: '#16a34a' }}></i>
                        {online > 0 && <span className="reports-nav-badge nav-live-badge">{online}</span>}
                    </Link>
                    <Link to={'/users'} title="Users: counts, plans, premium accounts and free trials"><i className="fa fa-user" aria-hidden="true"></i></Link>
                    <Link to={'/school'}><i className="fa fa-graduation-cap" aria-hidden="true"></i></Link>
                    {signedIn && <button type="button" className="nav-sign-out" onClick={signOut}>Sign out</button>}
                </div>
            </div>
        </nav>
    );
}

export default Navbar;
