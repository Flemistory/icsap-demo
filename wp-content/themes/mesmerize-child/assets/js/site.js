/**
 * ICSAP.RU — интерактив дочерней темы Mesmerize.
 * Без внешних зависимостей: меню, лайтбокс документов, появление при скролле.
 */
(function () {
	'use strict';

	var body = document.body;
	var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

	/* ------------------------------------------------------------------
	 * 1. Мобильная навигация и подменю
	 * ---------------------------------------------------------------- */
	var navToggle = document.querySelector('[data-nav-toggle]');
	var nav = document.getElementById('site-nav');
	var backdrop = document.querySelector('[data-nav-close]');
	var mobileQuery = window.matchMedia('(max-width: 1023px)');

	function setNav(open, returnFocus) {
		if (!navToggle || !nav) {
			return;
		}
		body.classList.toggle('nav-open', open);
		navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
		navToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
		if (backdrop) {
			backdrop.hidden = !open;
		}
		if (open) {
			var firstLink = nav.querySelector('a, button');
			if (firstLink) {
				// visibility переключается переходом — фокусируем после применения класса
				window.setTimeout(function () {
					if (body.classList.contains('nav-open')) {
						firstLink.focus({ preventScroll: true });
					}
				}, 30);
			}
		} else if (returnFocus) {
			navToggle.focus({ preventScroll: true });
		}
	}

	if (navToggle && nav) {
		navToggle.addEventListener('click', function () {
			setNav(!body.classList.contains('nav-open'), true);
		});

		if (backdrop) {
			backdrop.addEventListener('click', function () {
				setNav(false, true);
			});
		}

		nav.addEventListener('click', function (event) {
			var link = event.target.closest('a');
			if (link && body.classList.contains('nav-open')) {
				setNav(false, false);
			}
		});

		// Кнопки раскрытия подменю (только для мобильной панели)
		var parents = nav.querySelectorAll('.menu-item-has-children');
		Array.prototype.forEach.call(parents, function (item) {
			var link = item.querySelector(':scope > a');
			var submenu = item.querySelector(':scope > .sub-menu');
			if (!link || !submenu) {
				return;
			}
			var btn = document.createElement('button');
			btn.type = 'button';
			btn.className = 'submenu-toggle';
			btn.setAttribute('aria-expanded', 'false');
			btn.setAttribute('aria-label', 'Открыть подменю «' + link.textContent.trim() + '»');
			btn.innerHTML = '<svg class="icon submenu-toggle__icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M6 9l6 6 6-6"/></svg>';
			link.parentNode.insertBefore(btn, link.nextSibling);

			btn.addEventListener('click', function () {
				var expanded = btn.getAttribute('aria-expanded') === 'true';
				btn.setAttribute('aria-expanded', expanded ? 'false' : 'true');
				btn.setAttribute('aria-label', (expanded ? 'Открыть' : 'Закрыть') + ' подменю «' + link.textContent.trim() + '»');
				submenu.classList.toggle('is-open', !expanded);
			});
		});

		document.addEventListener('keydown', function (event) {
			if (event.key === 'Escape' && body.classList.contains('nav-open')) {
				setNav(false, true);
			}
		});

		var onBreakpointChange = function (event) {
			if (!event.matches && body.classList.contains('nav-open')) {
				setNav(false, false);
			}
		};
		if (mobileQuery.addEventListener) {
			mobileQuery.addEventListener('change', onBreakpointChange);
		} else if (mobileQuery.addListener) {
			mobileQuery.addListener(onBreakpointChange);
		}
	}

	/* ------------------------------------------------------------------
	 * 2. Лайтбокс для сканов документов
	 * ---------------------------------------------------------------- */
	var triggers = Array.prototype.slice.call(document.querySelectorAll('[data-lightbox]'));

	if (triggers.length) {
		var lightbox = document.createElement('div');
		lightbox.className = 'lightbox';
		lightbox.id = 'sap-lightbox';
		lightbox.setAttribute('role', 'dialog');
		lightbox.setAttribute('aria-modal', 'true');
		lightbox.setAttribute('aria-label', 'Просмотр документа');
		lightbox.hidden = true;
		lightbox.innerHTML =
			'<div class="lightbox__backdrop" data-lb-close></div>' +
			'<div class="lightbox__dialog">' +
				'<button class="lightbox__close" type="button" data-lb-close aria-label="Закрыть просмотр">' +
					'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
				'</button>' +
				'<button class="lightbox__nav lightbox__nav--prev" type="button" data-lb-prev aria-label="Предыдущий документ">' +
					'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M15 6l-6 6 6 6"/></svg>' +
				'</button>' +
				'<figure class="lightbox__figure">' +
					'<img class="lightbox__img" src="" alt="">' +
					'<figcaption class="lightbox__caption"></figcaption>' +
				'</figure>' +
				'<button class="lightbox__nav lightbox__nav--next" type="button" data-lb-next aria-label="Следующий документ">' +
					'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M9 6l6 6-6 6"/></svg>' +
				'</button>' +
				'<span class="lightbox__counter mono-label mono-label--light" aria-live="polite"></span>' +
			'</div>';
		document.body.appendChild(lightbox);

		var lbImg = lightbox.querySelector('.lightbox__img');
		var lbCaption = lightbox.querySelector('.lightbox__caption');
		var lbCounter = lightbox.querySelector('.lightbox__counter');
		var lbPrev = lightbox.querySelector('[data-lb-prev]');
		var lbNext = lightbox.querySelector('[data-lb-next]');
		var lbClose = lightbox.querySelector('.lightbox__close');
		var currentIndex = 0;
		var lastTrigger = null;

		var fillLightbox = function (index) {
			currentIndex = (index + triggers.length) % triggers.length;
			var trigger = triggers[currentIndex];
			var img = trigger.querySelector('img');
			var src = trigger.getAttribute('href') || trigger.getAttribute('data-lightbox') || (img ? img.src : '');
			var captionEl = trigger.closest('figure') ? trigger.closest('figure').querySelector('figcaption') : null;
			var caption = trigger.getAttribute('data-caption') || (captionEl ? captionEl.textContent.replace(/\s+/g, ' ').trim() : '');

			lbImg.src = src;
			lbImg.alt = img && img.alt ? img.alt : (caption || 'Документ');
			lbCaption.textContent = caption;
			lbCaption.hidden = !caption;
			lbCounter.textContent = (currentIndex + 1) + ' / ' + triggers.length;

			var multiple = triggers.length > 1;
			lbPrev.hidden = !multiple;
			lbNext.hidden = !multiple;
			lbCounter.hidden = !multiple;
		};

		var openLightbox = function (index, trigger) {
			lastTrigger = trigger || null;
			fillLightbox(index);
			lightbox.hidden = false;
			body.classList.add('lightbox-open');
			lbClose.focus({ preventScroll: true });
		};

		var closeLightbox = function () {
			lightbox.hidden = true;
			body.classList.remove('lightbox-open');
			lbImg.src = '';
			if (lastTrigger) {
				lastTrigger.focus({ preventScroll: true });
			}
		};

		triggers.forEach(function (trigger, index) {
			trigger.addEventListener('click', function (event) {
				event.preventDefault();
				openLightbox(index, trigger);
			});
		});

		lightbox.addEventListener('click', function (event) {
			if (event.target.closest('[data-lb-close]')) {
				closeLightbox();
			}
		});

		lbPrev.addEventListener('click', function () {
			fillLightbox(currentIndex - 1);
		});

		lbNext.addEventListener('click', function () {
			fillLightbox(currentIndex + 1);
		});

		document.addEventListener('keydown', function (event) {
			if (lightbox.hidden) {
				return;
			}
			if (event.key === 'Escape') {
				event.preventDefault();
				closeLightbox();
			} else if (event.key === 'ArrowLeft' && triggers.length > 1) {
				fillLightbox(currentIndex - 1);
			} else if (event.key === 'ArrowRight' && triggers.length > 1) {
				fillLightbox(currentIndex + 1);
			} else if (event.key === 'Tab') {
				var focusable = Array.prototype.slice.call(lightbox.querySelectorAll('button:not([hidden])'));
				if (!focusable.length) {
					return;
				}
				var first = focusable[0];
				var last = focusable[focusable.length - 1];
				if (event.shiftKey && document.activeElement === first) {
					event.preventDefault();
					last.focus();
				} else if (!event.shiftKey && document.activeElement === last) {
					event.preventDefault();
					first.focus();
				}
			}
		});
	}

	/* ------------------------------------------------------------------
	 * 3. Появление секций при скролле (однократно, 400 мс)
	 * ---------------------------------------------------------------- */
	if (!reduceMotion && 'IntersectionObserver' in window) {
		var revealItems = Array.prototype.slice.call(document.querySelectorAll('[data-reveal]'));

		if (revealItems.length) {
			revealItems.forEach(function (el) {
				var siblings = Array.prototype.slice.call(el.parentElement.children).filter(function (child) {
					return child.hasAttribute('data-reveal');
				});
				var order = siblings.indexOf(el);
				if (order > 0) {
					el.style.transitionDelay = Math.min(order, 3) * 60 + 'ms';
				}
				el.classList.add('reveal');
			});

			var observer = new IntersectionObserver(function (entries) {
				entries.forEach(function (entry) {
					if (entry.isIntersecting) {
						entry.target.classList.add('is-visible');
						observer.unobserve(entry.target);
					}
				});
			}, { threshold: 0.15, rootMargin: '0px 0px -4% 0px' });

			revealItems.forEach(function (el) {
				observer.observe(el);
			});
		}
	}
})();
