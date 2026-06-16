/* ============================================
   PROJECT SHOWCASE WEBSITE - JAVASCRIPT
   Handles: particles, typing effect, counters,
   dynamic cards, navbar, scroll animations,
   contact autofill, validation, toasts
   ============================================ */

document.addEventListener('DOMContentLoaded', () => {

  // Update navbar auth state
  if (typeof updateNavbarAuth === 'function') updateNavbarAuth();

  // 1. PARTICLE BACKGROUND (Futuristic Effect)
  // ──────────────────────────────────────────
  const canvas = document.getElementById('particleCanvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let particles = [];
    let mouse = { x: null, y: null };

    function resizeCanvas() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    // Track mouse for interactive glow
    window.addEventListener('mousemove', (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    });

    class Particle {
      constructor() {
        this.reset();
      }
      reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 2 + 0.5;
        this.speedX = (Math.random() - 0.5) * 0.4;
        this.speedY = (Math.random() - 0.5) * 0.4;
        this.opacity = Math.random() * 0.5 + 0.1;
        this.hue = Math.random() > 0.5 ? 239 : 280; // indigo or purple
      }
      update() {
        this.x += this.speedX;
        this.y += this.speedY;

        // Wrap around edges
        if (this.x < 0) this.x = canvas.width;
        if (this.x > canvas.width) this.x = 0;
        if (this.y < 0) this.y = canvas.height;
        if (this.y > canvas.height) this.y = 0;
      }
      draw() {
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${this.hue}, 80%, 70%, ${this.opacity})`;
        ctx.fill();
      }
    }

    // Create particles
    const particleCount = Math.min(80, Math.floor(window.innerWidth / 15));
    for (let i = 0; i < particleCount; i++) {
      particles.push(new Particle());
    }

    function drawLines() {
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 120) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.strokeStyle = `rgba(99, 102, 241, ${0.08 * (1 - dist / 120)})`;
            ctx.lineWidth = 0.5;
            ctx.stroke();
          }
        }

        // Mouse connection lines
        if (mouse.x && mouse.y) {
          const dx = particles[i].x - mouse.x;
          const dy = particles[i].y - mouse.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            ctx.beginPath();
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(129, 140, 248, ${0.15 * (1 - dist / 150)})`;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }
      }
    }

    function animateParticles() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.update();
        p.draw();
      });
      drawLines();
      requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  // ──────────────────────────────────────────
  // 2. TYPING EFFECT (Hero title)
  // ──────────────────────────────────────────
  const typingTarget = document.getElementById('typingTarget');
  if (typingTarget) {
    const words = ['Ambitions', 'Next Project', 'Professional Brand', 'Experience'];
    let wordIndex = 0;
    let charIndex = 0;
    let isDeleting = false;
    let typeSpeed = 100;

    function typeEffect() {
      const current = words[wordIndex];

      if (isDeleting) {
        typingTarget.textContent = current.substring(0, charIndex - 1);
        charIndex--;
        typeSpeed = 50;
      } else {
        typingTarget.textContent = current.substring(0, charIndex + 1);
        charIndex++;
        typeSpeed = 100;
      }

      if (!isDeleting && charIndex === current.length) {
        typeSpeed = 2000; // Pause at end
        isDeleting = true;
      } else if (isDeleting && charIndex === 0) {
        isDeleting = false;
        wordIndex = (wordIndex + 1) % words.length;
        typeSpeed = 400; // Pause before next word
      }

      setTimeout(typeEffect, typeSpeed);
    }
    typeEffect();
  }

  // ──────────────────────────────────────────
  // 3. COUNTER ANIMATION (Hero stats)
  // ──────────────────────────────────────────
  const counters = document.querySelectorAll('.hero-stat__number');
  let counterStarted = false;

  function animateCounters() {
    counters.forEach(counter => {
      const target = parseInt(counter.getAttribute('data-target'));
      const duration = 2000;
      const step = target / (duration / 16);
      let current = 0;

      function updateCounter() {
        current += step;
        if (current < target) {
          counter.textContent = Math.floor(current);
          requestAnimationFrame(updateCounter);
        } else {
          counter.textContent = target;
        }
      }
      updateCounter();
    });
  }

  // Trigger counters when hero is visible
  if (counters.length > 0) {
    const counterObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && !counterStarted) {
          counterStarted = true;
          animateCounters();
        }
      });
    }, { threshold: 0.5 });

    const heroStats = document.querySelector('.hero-stats');
    if (heroStats) counterObserver.observe(heroStats);
  }

  // ──────────────────────────────────────────
  // 4. DYNAMIC PROJECT CARDS + CATEGORY FILTER
  // ──────────────────────────────────────────
  const projectsGrid = document.getElementById('projectsGrid');
  const categoryTrack = document.getElementById('categoryTrack');
  const categoryEmpty = document.getElementById('categoryEmpty');

  if (projectsGrid && typeof PROJECTS !== 'undefined') {

    // -- Category icon map (fallback: fa-folder) --
    const CATEGORY_ICONS = {
      'All Projects':   'fa-solid fa-layer-group',
      'AI / ML':        'fa-solid fa-brain',
      'Dashboard':      'fa-solid fa-chart-line',
      'Portfolio':       'fa-solid fa-briefcase',
      'Data Analytics': 'fa-solid fa-magnifying-glass-chart',
      'Management':     'fa-solid fa-clipboard-list',
      'Desktop App':    'fa-solid fa-desktop',
      'Full Stack':     'fa-solid fa-code',
      'FinTech / AI':   'fa-solid fa-coins',
      'Web App':        'fa-solid fa-globe',
      'Mobile App':     'fa-solid fa-mobile-screen-button',
      'Automation':     'fa-solid fa-robot',
      'Blockchain':     'fa-solid fa-link',
      'Game Dev':       'fa-solid fa-gamepad',
      'IoT':            'fa-solid fa-microchip',
      'Cloud':          'fa-solid fa-cloud',
      'DevOps':         'fa-solid fa-gears',
      'Cybersecurity':  'fa-solid fa-shield-halved',
    };

    // -- Extract unique categories & counts --
    const categoryMap = {};
    PROJECTS.forEach(p => {
      const cat = p.category || 'Other';
      categoryMap[cat] = (categoryMap[cat] || 0) + 1;
    });

    // Set "All" count
    const countAllEl = document.getElementById('countAll');
    if (countAllEl) countAllEl.textContent = PROJECTS.length;

    // -- Generate category pills dynamically --
    if (categoryTrack) {
      Object.keys(categoryMap).sort().forEach(cat => {
        const icon = CATEGORY_ICONS[cat] || 'fa-solid fa-folder';
        const pill = document.createElement('button');
        pill.className = 'category-pill';
        pill.dataset.category = cat;
        pill.innerHTML = `
          <i class="${icon}"></i>
          <span>${cat}</span>
          <span class="category-pill__count">${categoryMap[cat]}</span>
        `;
        categoryTrack.appendChild(pill);
      });
    }

    // -- Render all project cards (with data-category) --
    PROJECTS.forEach(project => {
      const card = document.createElement('div');
      card.className = 'project-card';
      card.dataset.category = project.category || 'Other';
      card.innerHTML = `
        <a href="project.html?id=${project.id}" class="project-card__link">
          <div class="project-card__image-wrapper">
            <img
              src="${project.thumbnail}"
              alt="${project.title}"
              class="project-card__image"
              loading="lazy"
            />
            <span class="project-card__id-badge">${project.id}</span>
          </div>
          <div class="project-card__body">
            <div class="project-card__category-tag">${project.category || 'Other'}</div>
            <h3 class="project-card__title">${project.title}</h3>
            <p class="project-card__desc">${project.shortDesc}</p>
          </div>
        </a>
        <div class="project-card__body" style="padding-top:0">
          <div class="project-card__footer">
            <span class="project-card__price">${project.price}</span>
            <button class="project-card__btn" data-project-id="${project.id}" data-project-title="${project.title}">
              Place Order
            </button>
          </div>
        </div>
      `;
      projectsGrid.appendChild(card);
    });

    // -- Filter Logic --
    let activeCategory = 'all';

    function filterProjects(category) {
      activeCategory = category;
      const cards = projectsGrid.querySelectorAll('.project-card');
      let visibleCount = 0;

      cards.forEach((card, index) => {
        const cardCat = card.dataset.category;
        const shouldShow = (category === 'all') || (cardCat === category);

        if (shouldShow) {
          card.classList.remove('filter-hidden');
          card.classList.add('filter-visible');
          card.style.animationDelay = `${visibleCount * 0.06}s`;
          visibleCount++;
        } else {
          card.classList.remove('filter-visible');
          card.classList.add('filter-hidden');
          card.style.animationDelay = '0s';
        }
      });

      // Show / hide empty state
      if (categoryEmpty) {
        categoryEmpty.style.display = visibleCount === 0 ? 'block' : 'none';
      }

      // Update active pill
      document.querySelectorAll('.category-pill').forEach(pill => {
        pill.classList.toggle('active', pill.dataset.category === category);
      });
    }

    // -- Attach click handlers to pills --
    if (categoryTrack) {
      categoryTrack.addEventListener('click', (e) => {
        const pill = e.target.closest('.category-pill');
        if (!pill) return;
        const cat = pill.dataset.category;
        filterProjects(cat);

        // Smooth scroll the pill into view on mobile
        pill.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      });
    }
  }

  // ──────────────────────────────────────────
  // 4b. DYNAMIC DESIGN CARDS (from designs.js)
  // ──────────────────────────────────────────
  const designsGrid = document.querySelector('.designs-grid');

  if (designsGrid && typeof DESIGNS !== 'undefined') {
    DESIGNS.forEach(design => {
      const card = document.createElement('div');
      card.className = 'project-card';
      card.innerHTML = `
        <a href="design.html?id=${design.id}" class="project-card__link">
          <div class="project-card__image-wrapper">
            <img
              src="${design.thumbnail}"
              alt="${design.title}"
              class="project-card__image"
              loading="lazy"
            />
            <span class="project-card__id-badge">${design.id}</span>
          </div>
          <div class="project-card__body">
            <h3 class="project-card__title">${design.title}</h3>
            <p class="project-card__desc">${design.shortDesc}</p>
            <div class="detail-tech-tags" style="margin-top: -8px; margin-bottom: 20px;">
              ${design.techStack.slice(0, 3).map(t => `<span class="tech-tag" style="padding: 4px 10px; font-size: 0.7rem;">${t}</span>`).join('')}
            </div>
          </div>
        </a>
        <div class="project-card__body" style="padding-top:0">
          <div class="project-card__footer">
            <span class="project-card__price">${design.price}</span>
            <button class="project-card__btn" data-project-id="${design.id}" data-project-title="${design.title}">
              <i class="fa-solid fa-cart-shopping"></i> Place Order
            </button>
          </div>
        </div>
      `;
      designsGrid.appendChild(card);
    });
  }

  // ──────────────────────────────────────────
  // 5. NAVBAR — scroll effect & mobile toggle
  // ──────────────────────────────────────────
  const navbar = document.querySelector('.navbar');
  const navToggle = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  window.addEventListener('scroll', () => {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
  });

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      navLinks.classList.toggle('active');
    });
  }

  if (navLinks) {
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('active');
      });
    });
  }

  // ──────────────────────────────────────────
  // 6. SCROLL REVEAL — fade-in project cards
  // ──────────────────────────────────────────
  const revealElements = document.querySelectorAll('.project-card, .contact-form-card, .contact-info');

  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry, index) => {
      if (entry.isIntersecting) {
        setTimeout(() => {
          entry.target.classList.add('visible');
        }, index * 100);
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  revealElements.forEach(el => revealObserver.observe(el));

  // ──────────────────────────────────────────
  // 7. ORDER MODAL LOGIC
  // ──────────────────────────────────────────
  const modalOverlay = document.getElementById('orderModalOverlay');
  const closeBtn = document.getElementById('closeOrderModal');
  const orderForm = document.getElementById('orderForm');
  const orderProjectNameField = document.getElementById('orderProjectName');
  const orderSubjectField = document.getElementById('orderSubject');

  function openOrderModal(id, title) {
    if (!modalOverlay) return;
    if (orderProjectNameField) orderProjectNameField.value = `${title} (${id})`;
    if (orderSubjectField) orderSubjectField.value = `New Order Request: ${title} [${id}]`;
    modalOverlay.classList.add('show');
    document.body.style.overflow = 'hidden'; // Prevent scroll
  }

  function closeOrderModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('show');
    document.body.style.overflow = '';
  }

  if (closeBtn) closeBtn.addEventListener('click', closeOrderModal);
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) closeOrderModal();
    });
  }

  // Handle Order Form Submission (AJAX)
  if (orderForm) {
    handleFormSubmission(orderForm, 'Order request sent! We will contact you soon. 🚀');
  }

  // Attach to project card buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.project-card__btn');
    if (btn) {
      const pid = btn.getAttribute('data-project-id');
      const ptitle = btn.getAttribute('data-project-title') || pid;
      openOrderModal(pid, ptitle);
    }
  });

  // ──────────────────────────────────────────
  // 8. AUTO-FILL FROM DETAIL PAGE (Redirect to modal)
  // ──────────────────────────────────────────
  const storedProjectId = sessionStorage.getItem('autofill_project_id');
  if (storedProjectId) {
    sessionStorage.removeItem('autofill_project_id');
    // Find project title from projects.js or designs.js if possible, or just use ID
    let projectTitle = storedProjectId;
    if (typeof PROJECTS !== 'undefined') {
      const p = PROJECTS.find(item => item.id === storedProjectId);
      if (p) projectTitle = p.title;
    }
    if (projectTitle === storedProjectId && typeof DESIGNS !== 'undefined') {
      const d = DESIGNS.find(item => item.id === storedProjectId);
      if (d) projectTitle = d.title;
    }

    setTimeout(() => {
      openOrderModal(storedProjectId, projectTitle);
    }, 800);
  }

  // ──────────────────────────────────────────
  // 9. FORM VALIDATION & SUBMISSION
  // ──────────────────────────────────────────
  const contactForm = document.getElementById('contactForm');

  if (contactForm) {
    handleFormSubmission(contactForm, 'Custom project request sent! 🎉');
  }

  // Helper function for Web3Forms AJAX submission
  function handleFormSubmission(form, successMsg) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.innerHTML;

      // Loading state
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Sending...';

      const formData = new FormData(form);
      const object = Object.fromEntries(formData);
      const json = JSON.stringify(object);

      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: json
      })
        .then(async (response) => {
          const resJson = await response.json();
          if (response.status === 200) {
            showToast(successMsg);
            
            // If it's the order form, also save to MongoDB via API
            if (form.id === 'orderForm') {
              if (typeof isLoggedIn === 'function' && isLoggedIn()) {
                const projectIdRaw = document.getElementById('orderProjectName').value || '';
                // The value format is typically "Project Name (PRJ-ID)" or similar.
                // We'll extract safely or just send the raw string
                const match = projectIdRaw.match(/(.*)\s*\((.*?)\)/);
                let pName = projectIdRaw;
                let pId = 'CUSTOM';
                if (match) {
                  pName = match[1].trim();
                  pId = match[2].trim();
                }

                try {
                  await authFetch('/api/orders', {
                    method: 'POST',
                    body: JSON.stringify({
                      projectId: pId,
                      projectName: pName,
                      customerName: document.getElementById('orderName').value,
                      customerEmail: document.getElementById('orderEmail').value,
                      customerPhone: document.getElementById('orderPhone').value,
                      description: document.getElementById('orderDescription').value
                    })
                  });
                } catch (dbErr) {
                  console.error('Failed to save order to DB:', dbErr);
                }
              }
              
              form.reset();
              setTimeout(closeOrderModal, 1000);
            } else {
              form.reset();
            }
          } else {
            showToast(resJson.message || "Submission failed", 'error');
          }
        })
        .catch(error => {
          console.error('Form submission error:', error);
          showToast("Something went wrong!", 'error');
        })
        .finally(() => {
          submitBtn.disabled = false;
          submitBtn.innerHTML = originalBtnText;
        });
    });
  }

  // ──────────────────────────────────────────
  // 10. TOAST NOTIFICATION
  // ──────────────────────────────────────────
  function showToast(message, type = 'success') {
    const existing = document.querySelector('.toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = 'toast';
    toast.textContent = message;

    if (type === 'error') {
      toast.style.borderColor = 'rgba(239, 68, 68, 0.4)';
      toast.style.color = '#ef4444';
    }

    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('show'));

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 400);
    }, 4000);
  }

  // ──────────────────────────────────────────
  // 11. ACTIVE NAV LINK HIGHLIGHT
  // ──────────────────────────────────────────
  const sections = document.querySelectorAll('section[id]');

  window.addEventListener('scroll', () => {
    const scrollPos = window.scrollY + 120;
    sections.forEach(section => {
      const top = section.offsetTop;
      const height = section.offsetHeight;
      const id = section.getAttribute('id');
      const link = document.querySelector(`.nav-links a[href="#${id}"]`);
      if (link) {
        link.style.color = (scrollPos >= top && scrollPos < top + height) ? '#f0f0f5' : '';
      }
    });
  });
});
