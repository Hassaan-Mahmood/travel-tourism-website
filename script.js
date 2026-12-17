"use strict";

/* SafarTrips — small interactions */
(function () {
  var toastTimer = null;

  function $(selector, scope) {
    return (scope || document).querySelector(selector);
  }
  function $$(selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  }

  function showToast(message) {
    var toast = $("#toast");
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.hidden = true;
    }, 3400);
  }

  function scrollToId(id) {
    var target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function todayISO() {
    var now = new Date();
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
  }

  function prettyDate(iso) {
    var parts = iso.split("-");
    if (parts.length !== 3) return iso;
    var date = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    return date.toLocaleDateString("en-GB", {
      weekday: "short",
      day: "numeric",
      month: "long",
      year: "numeric"
    });
  }

  /* ---------- Header, mobile menu, active link, back to top ---------- */
  var header = $(".site-header");
  var navToggle = $("#navToggle");
  var mainNav = $("#mainNav");
  var backToTop = $("#backToTop");

  function closeMenu() {
    mainNav.classList.remove("open");
    navToggle.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
  }

  navToggle.addEventListener("click", function () {
    var isOpen = mainNav.classList.toggle("open");
    navToggle.classList.toggle("open", isOpen);
    navToggle.setAttribute("aria-expanded", String(isOpen));
    navToggle.setAttribute("aria-label", isOpen ? "Close menu" : "Open menu");
  });

  $$(".nav-link, .brand, .footer-col a").forEach(function (link) {
    link.addEventListener("click", closeMenu);
  });

  document.addEventListener("click", function (event) {
    if (
      mainNav.classList.contains("open") &&
      !mainNav.contains(event.target) &&
      !navToggle.contains(event.target)
    ) {
      closeMenu();
    }
  });

  window.addEventListener(
    "scroll",
    function () {
      header.classList.toggle("scrolled", window.scrollY > 10);
      backToTop.classList.toggle("show", window.scrollY > 600);
    },
    { passive: true }
  );

  backToTop.addEventListener("click", function () {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  if ("IntersectionObserver" in window) {
    var sectionObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            $$(".nav-link").forEach(function (link) {
              link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + entry.target.id
              );
            });
          }
        });
      },
      { rootMargin: "-40% 0px -55% 0px" }
    );
    ["home", "destinations", "packages", "about", "gallery", "contact"].forEach(
      function (id) {
        var section = document.getElementById(id);
        if (section) sectionObserver.observe(section);
      }
    );
  }

  /* ---------- Dates: no past dates ---------- */
  ["searchDate", "contactDate"].forEach(function (id) {
    var input = document.getElementById(id);
    if (input) input.min = todayISO();
  });

  /* ---------- Hero search ---------- */
  var searchForm = $("#searchForm");
  var searchResult = $("#searchResult");

  searchForm.addEventListener("submit", function (event) {
    event.preventDefault();
    var destination = $("#searchDestination").value;
    var date = $("#searchDate").value;
    var travellers = $("#searchTravellers").value;

    searchResult.className = "search-result show";

    if (!destination) {
      searchResult.classList.add("error");
      searchResult.textContent = "Please choose a destination first.";
      $("#searchDestination").focus();
      return;
    }
    if (!date) {
      searchResult.classList.add("error");
      searchResult.textContent = "Please pick a travel date for " + destination + ".";
      $("#searchDate").focus();
      return;
    }
    if (date < todayISO()) {
      searchResult.classList.add("error");
      searchResult.textContent = "That date has passed — please choose a future date.";
      $("#searchDate").focus();
      return;
    }

    var peopleText =
      travellers === "6"
        ? "6 or more travellers"
        : travellers + (travellers === "1" ? " traveller" : " travellers");
    searchResult.classList.add("success");
    searchResult.textContent =
      "Great choice! " + destination + " for " + peopleText + " on " +
      prettyDate(date) + " is available to request. We highlighted it below.";

    $$(".destination-card").forEach(function (card) {
      card.classList.remove("highlight");
    });
    var match = $('.destination-card[data-destination="' + destination + '"]');
    if (match) {
      window.setTimeout(function () {
        match.scrollIntoView({ behavior: "smooth", block: "center" });
        match.classList.add("highlight");
        window.setTimeout(function () {
          match.classList.remove("highlight");
        }, 3200);
      }, 650);
    }
  });

  /* ---------- Preselect a trip in the contact form ---------- */
  var tripSelect = $("#tripSelect");
  var contactMessage = $("#contactMessage");

  function preselectTrip(value, kind) {
    tripSelect.value = value;
    clearFieldError("trip");
    if (kind === "package") {
      contactMessage.value =
        "Hello SafarTrips, I would like to book the " + value +
        " package. Please share the available dates and total price.";
    } else if (!contactMessage.value.trim()) {
      contactMessage.value =
        "Hello SafarTrips, I am interested in a trip to " + value +
        ". Please share the details.";
    }
    scrollToId("contact");
    showToast(value + " selected — just add your details below.");
    window.setTimeout(function () {
      $("#contactName").focus({ preventScroll: true });
    }, 800);
  }

  $$("[data-view-trip]").forEach(function (button) {
    button.addEventListener("click", function () {
      preselectTrip(button.getAttribute("data-view-trip"), "destination");
    });
  });

  $$("[data-book-package]").forEach(function (button) {
    button.addEventListener("click", function () {
      preselectTrip(button.getAttribute("data-book-package"), "package");
    });
  });

  /* ---------- Animated counters ---------- */
  function animateCounter(element) {
    var target = parseFloat(element.getAttribute("data-target"));
    var decimals = parseInt(element.getAttribute("data-decimals") || "0", 10);
    var duration = 1600;
    var start = null;

    function step(timestamp) {
      if (!start) start = timestamp;
      var progress = Math.min((timestamp - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      var value = target * eased;
      element.textContent =
        decimals > 0
          ? value.toFixed(decimals)
          : Math.round(value).toLocaleString("en-US");
      if (progress < 1) window.requestAnimationFrame(step);
    }
    window.requestAnimationFrame(step);
  }

  var statsGrid = $("#statsGrid");
  if (statsGrid && "IntersectionObserver" in window) {
    var statsObserver = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            $$(".counter", statsGrid).forEach(animateCounter);
            statsObserver.disconnect();
          }
        });
      },
      { threshold: 0.35 }
    );
    statsObserver.observe(statsGrid);
  } else if (statsGrid) {
    $$(".counter", statsGrid).forEach(animateCounter);
  }

  /* ---------- Modals (shared helpers) ---------- */
  var lastFocused = null;

  function openModal(modal) {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    var focusable = modal.querySelector("button, input, select, textarea");
    if (focusable) focusable.focus();
  }

  function closeModal(modal) {
    modal.hidden = true;
    document.body.style.overflow = "";
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  }

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    ["authModal", "galleryModal"].forEach(function (id) {
      var modal = document.getElementById(id);
      if (modal && !modal.hidden) closeModal(modal);
    });
    closeMenu();
  });

  /* ---------- Login / Register ---------- */
  var authModal = $("#authModal");
  var authMode = "login";

  function setAuthMode(mode) {
    authMode = mode;
    $$("[data-auth-tab]").forEach(function (tab) {
      tab.setAttribute(
        "aria-selected",
        String(tab.getAttribute("data-auth-tab") === mode)
      );
    });
    $("#authNameField").hidden = mode !== "register";
    $("#authTitle").textContent =
      mode === "register" ? "Create your account" : "Welcome back";
    $("#authText").textContent =
      mode === "register"
        ? "Register to save trips, manage bookings and travel faster."
        : "Log in to see your saved trips and bookings.";
    $("#authSubmit").textContent = mode === "register" ? "Register" : "Login";
    $("#authPassword").setAttribute(
      "autocomplete",
      mode === "register" ? "new-password" : "current-password"
    );
    var message = $("#authMessage");
    message.textContent = "";
    message.className = "auth-message";
  }

  $$("[data-auth-open]").forEach(function (button) {
    button.addEventListener("click", function () {
      closeMenu();
      setAuthMode(button.getAttribute("data-auth-open"));
      openModal(authModal);
    });
  });

  $$("[data-auth-tab]").forEach(function (tab) {
    tab.addEventListener("click", function () {
      setAuthMode(tab.getAttribute("data-auth-tab"));
    });
  });

  $$("[data-auth-close]").forEach(function (button) {
    button.addEventListener("click", function () {
      closeModal(authModal);
    });
  });

  authModal.addEventListener("click", function (event) {
    if (event.target === authModal) closeModal(authModal);
  });

  $("#authForm").addEventListener("submit", function (event) {
    event.preventDefault();
    var name = $("#authName").value.trim();
    var email = $("#authEmail").value.trim();
    var password = $("#authPassword").value;
    var message = $("#authMessage");
    var emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

    message.className = "auth-message error";
    if (authMode === "register" && name.length < 2) {
      message.textContent = "Please enter your full name.";
      $("#authName").focus();
      return;
    }
    if (!emailOk) {
      message.textContent = "Please enter a valid email address.";
      $("#authEmail").focus();
      return;
    }
    if (password.length < 6) {
      message.textContent = "Your password needs at least 6 characters.";
      $("#authPassword").focus();
      return;
    }

    message.className = "auth-message success";
    message.textContent =
      authMode === "register"
        ? "Welcome aboard, " + name.split(" ")[0] +
          "! Your SafarTrips account is ready (demo)."
        : "Welcome back! You are logged in (demo).";
    this.reset();
    window.setTimeout(function () {
      closeModal(authModal);
      showToast(
        authMode === "register"
          ? "Account created — happy travelling!"
          : "Logged in — happy travelling!"
      );
    }, 1100);
  });

  /* ---------- Gallery lightbox ---------- */
  var galleryModal = $("#galleryModal");

  $$(".gallery-item").forEach(function (item) {
    item.addEventListener("click", function () {
      var art = item.querySelector("svg");
      $("#galleryModalArt").innerHTML = art ? art.outerHTML : "";
      $("#galleryCaption").textContent =
        item.getAttribute("data-caption") || "";
      openModal(galleryModal);
    });
  });

  $$("[data-gallery-close]").forEach(function (button) {
    button.addEventListener("click", function () {
      closeModal(galleryModal);
    });
  });

  galleryModal.addEventListener("click", function (event) {
    if (event.target === galleryModal) closeModal(galleryModal);
  });

  /* ---------- Social links ---------- */
  $$("[data-social]").forEach(function (link) {
    link.addEventListener("click", function (event) {
      event.preventDefault();
      showToast(
        "Follow SafarTrips on " + link.getAttribute("data-social") +
          " — link coming soon."
      );
    });
  });

  /* ---------- Contact form validation ---------- */
  var contactForm = $("#contactForm");
  var formSummary = $("#formSummary");
  var formSuccess = $("#formSuccess");

  function setFieldError(key, message) {
    var errorEl = document.getElementById("error-" + key);
    if (!errorEl) return;
    errorEl.textContent = message;
    var field = errorEl.closest(".form-field");
    if (field) field.classList.toggle("invalid", Boolean(message));
  }

  function clearFieldError(key) {
    setFieldError(key, "");
  }

  function validateContact() {
    var name = $("#contactName").value.trim();
    var email = $("#contactEmail").value.trim();
    var trip = tripSelect.value;
    var date = $("#contactDate").value;
    var travellers = Number($("#contactTravellers").value);
    var messageText = contactMessage.value.trim();
    var errors = [];

    if (name.length < 2) {
      setFieldError("name", "Please enter your full name.");
      errors.push("your name");
    } else clearFieldError("name");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFieldError("email", "Please enter a valid email address.");
      errors.push("a valid email");
    } else clearFieldError("email");

    if (!trip) {
      setFieldError("trip", "Please choose a destination or package.");
      errors.push("a destination or package");
    } else clearFieldError("trip");

    if (!date) {
      setFieldError("date", "Please choose a preferred date.");
      errors.push("a preferred date");
    } else if (date < todayISO()) {
      setFieldError("date", "Please choose a date in the future.");
      errors.push("a future date");
    } else clearFieldError("date");

    if (!travellers || travellers < 1 || travellers > 30) {
      setFieldError("travellers", "Travellers must be between 1 and 30.");
      errors.push("the number of travellers");
    } else clearFieldError("travellers");

    if (messageText.length < 10) {
      setFieldError("message", "Please write a little more (at least 10 characters).");
      errors.push("a short message");
    } else clearFieldError("message");

    return {
      errors: errors,
      data: {
        name: name,
        email: email,
        trip: trip,
        date: date,
        travellers: travellers,
        message: messageText
      }
    };
  }

  ["contactName", "contactEmail", "tripSelect", "contactDate",
   "contactTravellers", "contactMessage"].forEach(function (id) {
    var input = document.getElementById(id);
    if (!input) return;
    input.addEventListener("input", function () {
      var field = input.closest(".form-field");
      if (field) field.classList.remove("invalid");
    });
    input.addEventListener("change", function () {
      var field = input.closest(".form-field");
      if (field) field.classList.remove("invalid");
    });
  });

  contactForm.addEventListener("submit", function (event) {
    event.preventDefault();
    formSuccess.hidden = true;
    var result = validateContact();

    if (result.errors.length > 0) {
      formSummary.hidden = false;
      formSummary.textContent =
        "Almost there — please add " + result.errors.join(", ") + ".";
      var firstInvalid = $(".form-field.invalid input, .form-field.invalid select, .form-field.invalid textarea");
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    formSummary.hidden = true;
    var data = result.data;
    formSuccess.hidden = false;
    formSuccess.textContent =
      "Thank you, " + data.name.split(" ")[0] + "! Your request for " +
      data.trip + " on " + prettyDate(data.date) + " for " +
      data.travellers + (data.travellers === 1 ? " traveller" : " travellers") +
      " has been received. We will reply to " + data.email +
      " within one working day.";

    contactForm.reset();
    $("#contactTravellers").value = "2";
    showToast("Request sent — we will be in touch soon.");
    formSuccess.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  /* ---------- Footer year ---------- */
  $("#year").textContent = String(new Date().getFullYear());
})();
