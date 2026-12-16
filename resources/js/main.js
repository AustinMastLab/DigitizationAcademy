/*
 * Copyright (c) 2022. Digitization Academy
 * idigacademy@gmail.com
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU General Public License for more details.
 *
 * You should have received a copy of the GNU General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

// The site's page behaviour, in plain JavaScript. Bootstrap's own plugins (collapse, offcanvas, tabs) are in bootstrap.js.

import { Offcanvas } from './bootstrap';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const desktopMenu = window.matchMedia('(min-width: 992px)');

/**
 * Slide an element open or closed by animating its height, like jQuery's slideToggle.
 */
function slide(element, open, duration = 400) {
    const isOpen = getComputedStyle(element).display !== 'none';
    if (open === isOpen) {
        return;
    }

    element.getAnimations().forEach((animation) => animation.cancel());
    element.style.display = 'block';
    const fullHeight = `${element.scrollHeight}px`;

    if (prefersReducedMotion()) {
        element.style.display = open ? 'block' : 'none';
        return;
    }

    element.style.overflow = 'hidden';
    const animation = element.animate(
        { height: open ? ['0px', fullHeight] : [fullHeight, '0px'] },
        { duration, easing: 'ease' }
    );
    animation.onfinish = () => {
        element.style.overflow = '';
        element.style.display = open ? 'block' : 'none';
    };
}

/**
 * The back-to-top button: shown, and reachable by keyboard, once the page has scrolled 300px.
 */
function backToTop() {
    const button = document.getElementById('backto-top');
    if (!button) {
        return;
    }

    const update = () => {
        const show = window.scrollY > 300;
        button.classList.toggle('show', show);
        button.setAttribute('aria-hidden', show ? 'false' : 'true');
        button.setAttribute('tabindex', show ? '0' : '-1');
    };

    update();
    window.addEventListener('scroll', update, { passive: true });

    button.addEventListener('click', (event) => {
        event.preventDefault();
        window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    });
}

/**
 * The sticky main menu, with a placeholder of the same height so the page doesn't jump.
 */
function stickyHeader() {
    const menu = document.querySelector('.digi-mainmenu');
    const placeholder = document.getElementById('digi-sticky-placeholder');
    if (!document.body.classList.contains('sticky-header') || !menu || !placeholder) {
        return;
    }

    const update = () => {
        const topHeaderHeight = document.querySelector('.digi-header-top')?.offsetHeight ?? 0;
        if (window.scrollY > topHeaderHeight + 200) {
            menu.classList.add('digi-sticky');
            placeholder.style.height = `${menu.offsetHeight}px`;
        } else {
            menu.classList.remove('digi-sticky');
            placeholder.style.height = '0px';
        }
    };

    window.addEventListener('scroll', update, { passive: true });
}

/**
 * Below 992px the main menu is an offcanvas panel whose submenus slide open; above it, a normal menu.
 */
function mobileMenu() {
    const nav = document.getElementById('mobilemenu-popup');
    if (!nav) {
        return;
    }

    const parents = nav.querySelectorAll('.menu-item-has-children');

    parents.forEach((parent) => {
        parent.querySelector(':scope > a')?.addEventListener('click', (event) => {
            if (!nav.classList.contains('offcanvas')) {
                return;
            }

            event.preventDefault();
            const submenu = parent.querySelector(':scope > .digi-submenu');
            const opening = !parent.classList.contains('open');

            parents.forEach((other) => {
                if (other !== parent) {
                    other.classList.remove('open');
                    const otherSubmenu = other.querySelector(':scope > .digi-submenu');
                    if (otherSubmenu) {
                        slide(otherSubmenu, false);
                    }
                }
            });

            parent.classList.toggle('open', opening);
            if (submenu) {
                slide(submenu, opening);
            }
        });
    });

    const applyLayout = () => {
        if (desktopMenu.matches) {
            Offcanvas.getInstance(nav)?.dispose();
            document.querySelectorAll('.offcanvas-backdrop').forEach((backdrop) => backdrop.remove());
            document.body.classList.remove('mobilemenu-active');
            document.body.style.removeProperty('overflow');
            document.body.style.removeProperty('padding-right');
            nav.classList.remove('offcanvas', 'show', 'showing', 'hiding');
            nav.removeAttribute('style');
            nav.removeAttribute('role');
            nav.removeAttribute('aria-modal');
            nav.querySelectorAll('.digi-submenu').forEach((submenu) => submenu.removeAttribute('style'));
            parents.forEach((parent) => parent.classList.remove('open'));
        } else {
            document.body.classList.add('mobilemenu-active');
            nav.classList.add('offcanvas');
        }
    };

    applyLayout();
    desktopMenu.addEventListener('change', applyLayout);
}

/**
 * A 3D tilt that follows the pointer on the page banners' specimen images.
 */
function tilt() {
    const images = document.querySelectorAll('.paralax-image');
    if (!images.length || prefersReducedMotion() || !window.matchMedia('(hover: hover)').matches) {
        return;
    }

    const maxTilt = 12;
    const easing = 'transform 1000ms cubic-bezier(.03,.98,.52,.99)';

    images.forEach((image) => {
        let resetTimer;

        image.addEventListener('pointerenter', () => {
            clearTimeout(resetTimer);
            image.style.willChange = 'transform';
            image.style.transition = easing;
            resetTimer = setTimeout(() => (image.style.transition = ''), 1000);
        });

        image.addEventListener('pointermove', (event) => {
            const box = image.getBoundingClientRect();
            const x = (event.clientX - box.left) / box.width;
            const y = (event.clientY - box.top) / box.height;
            const tiltX = (maxTilt / 2 - x * maxTilt).toFixed(2);
            const tiltY = (y * maxTilt - maxTilt / 2).toFixed(2);
            image.style.transform = `perspective(1000px) rotateX(${tiltY}deg) rotateY(${tiltX}deg) scale3d(1, 1, 1)`;
        });

        image.addEventListener('pointerleave', () => {
            clearTimeout(resetTimer);
            image.style.transition = easing;
            image.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
            resetTimer = setTimeout(() => {
                image.style.transition = '';
                image.style.willChange = '';
            }, 1000);
        });
    });
}

/**
 * Mark the menu link whose id matches the current page (e.g. id="team" on /team).
 */
function activeMenuLink() {
    const segments = window.location.pathname.split('/');
    const current = segments[segments.length - 1];
    if (!current) {
        return;
    }

    document.querySelectorAll('.mainmenu li a, .main-navigation li a').forEach((link) => {
        if (link.id === current) {
            link.classList.add('active');
            link.closest('.menu-item-has-children')?.classList.add('menu-item-open');
        }
    });
}

/**
 * Highlight the testimonial under the pointer.
 */
function testimonialHover() {
    const cards = document.querySelectorAll('.testimonial-grid');
    cards.forEach((card) => {
        card.addEventListener('mouseenter', () => {
            cards.forEach((other) => other.classList.remove('active'));
            card.classList.add('active');
        });
    });
}

/**
 * The catalog's All / Upcoming / Past tabs load their courses from the server into one shared panel.
 */
function courseCatalog() {
    const panel = document.getElementById('courseContent');
    const initialTab = document.getElementById('upcoming-tab');
    if (!panel || !initialTab) {
        return;
    }

    const load = async (url) => {
        panel.innerHTML = '<div class="content-loader text-center py-5"><div class="spinner-border text-primary" role="status"><span class="visually-hidden">Loading...</span></div></div>';

        try {
            const response = await fetch(url, { headers: { 'X-Requested-With': 'XMLHttpRequest' } });
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}`);
            }
            panel.innerHTML = await response.text();
        } catch (error) {
            panel.innerHTML = '<div class="alert alert-danger">Error loading content. Please try again.</div>';
            console.error('Error loading content:', error);
        }
    };

    panel.setAttribute('aria-labelledby', initialTab.id);
    load(initialTab.dataset.url);

    document.querySelectorAll('.course-tab').forEach((tab) => {
        tab.addEventListener('click', (event) => {
            event.preventDefault();
            document.querySelectorAll('.course-tab[role="tab"]').forEach((other) => other.setAttribute('aria-selected', 'false'));
            tab.setAttribute('aria-selected', 'true');
            panel.setAttribute('aria-labelledby', tab.id);
            load(tab.dataset.url);
        });
    });
}

backToTop();
stickyHeader();
mobileMenu();
tilt();
activeMenuLink();
testimonialHover();
courseCatalog();
