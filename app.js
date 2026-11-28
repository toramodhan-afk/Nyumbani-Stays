"use strict";

const COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay",
  "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii",
  "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
  "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi",
  "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River",
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];

const PROPERTY_TYPES = [
  "All stays", "Hotels", "Apartments", "Entire homes", "Holiday homes", "Resorts",
  "Bed and breakfasts", "Villas", "Guest houses", "Homestays", "Cottages", "Studios"
];

const INITIAL_PROPERTIES = [
  {
    id: "coast-house", name: "The Baobab House", location: "Diani, Kwale", county: "Kwale",
    type: "Entire homes", price: 14500, bedrooms: 3, beds: 4, bathrooms: 2, guests: 6,
    floor: "", image: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1000&q=80",
    description: "A calm, light-filled home tucked among the palms of Diani. Gather on the veranda after a day at the beach, or wander down to the shoreline at your own pace.",
    amenities: ["Wi-Fi", "Kitchen", "Private garden", "Free parking", "Beach access"],
    checkin: "3:00 PM", checkout: "10:00 AM", rules: "No parties or events. Quiet hours after 10:00 PM. Maximum 6 guests."
  },
  {
    id: "garden-apartment", name: "Kilele Garden Apartment", location: "Lavington, Nairobi", county: "Nairobi",
    type: "Apartments", price: 9200, bedrooms: 2, beds: 2, bathrooms: 2, guests: 4,
    floor: "2nd floor", image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80",
    description: "A welcoming city retreat with generous windows, a leafy shared garden and room to settle in. Well placed for cafés, shops and the city's everyday conveniences.",
    amenities: ["Wi-Fi", "Kitchen", "Pool", "Secure parking", "Lift"],
    checkin: "2:00 PM", checkout: "11:00 AM", rules: "No parties. Only registered guests may stay overnight."
  },
  {
    id: "lake-cottage", name: "Lakeview Cottage", location: "Kisumu, Kisumu", county: "Kisumu",
    type: "Cottages", price: 11800, bedrooms: 2, beds: 3, bathrooms: 1, guests: 4,
    floor: "", image: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=80",
    description: "A quiet cottage with open skies and a slower rhythm. Enjoy a private outdoor space and easy access to the lakeside and local dining.",
    amenities: ["Wi-Fi", "Kitchenette", "Outdoor dining", "Parking"],
    checkin: "2:00 PM", checkout: "10:00 AM", rules: "No parties or events. Children must be supervised outdoors."
  },
  {
    id: "rural-villa", name: "Acacia Ridge Villa", location: "Nanyuki, Laikipia", county: "Laikipia",
    type: "Villas", price: 22500, bedrooms: 4, beds: 5, bathrooms: 3, guests: 8,
    floor: "", image: "https://images.unsplash.com/photo-1613490493576-7fde63acd811?auto=format&fit=crop&w=1000&q=80",
    description: "A spacious villa framed by acacia and mountain air. Settle into a generous living space and take in the wide-open landscape from the terrace.",
    amenities: ["Wi-Fi", "Full kitchen", "Fireplace", "Garden", "Private parking"],
    checkin: "3:00 PM", checkout: "10:00 AM", rules: "Prior authorisation is required for gatherings. Maximum 8 overnight guests."
  },
  {
    id: "old-town-stay", name: "The Old Town Courtyard", location: "Old Town, Mombasa", county: "Mombasa",
    type: "Guest houses", price: 7600, bedrooms: 1, beds: 1, bathrooms: 1, guests: 2,
    floor: "1st floor", image: "https://images.unsplash.com/photo-1600210491892-03d54c0aaf87?auto=format&fit=crop&w=1000&q=80",
    description: "A characterful guest house with a peaceful courtyard at its heart. Step outside to discover the history, colours and flavours of Old Town.",
    amenities: ["Wi-Fi", "Breakfast available", "Courtyard", "Air conditioning"],
    checkin: "2:00 PM", checkout: "11:00 AM", rules: "No parties. Please respect the quiet shared courtyard."
  },
  {
    id: "forest-retreat", name: "Miti House Retreat", location: "Nanyuki, Laikipia", county: "Laikipia",
    type: "Holiday homes", price: 16800, bedrooms: 3, beds: 4, bathrooms: 2, guests: 6,
    floor: "", image: "https://images.unsplash.com/photo-1449158743715-0a90ebb6d2d8?auto=format&fit=crop&w=1000&q=80",
    description: "A tucked-away home for unhurried mornings, with a warm living room and a garden that invites you to stay a while.",
    amenities: ["Wi-Fi", "Kitchen", "Garden", "Fireplace", "Parking"],
    checkin: "3:00 PM", checkout: "10:00 AM", rules: "No parties or events. Please keep noise low after 9:00 PM."
  }
];

const STORAGE_KEYS = {
  properties: "nyumbani-properties-v1",
  favorites: "nyumbani-favorites-v1"
};

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch (error) {
    console.error(`Could not read ${key} from local storage.`, error);
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Could not save ${key} to local storage.`, error);
    showToast("Your browser could not save this change.");
  }
}

const supabaseConfig = window.NYUMBANI_SUPABASE_CONFIG;
const supabaseConfigured = Boolean(
  window.supabase &&
  supabaseConfig &&
  supabaseConfig.url.startsWith("https://") &&
  !supabaseConfig.url.includes("YOUR_PROJECT_ID") &&
  supabaseConfig.anonKey &&
  !supabaseConfig.anonKey.includes("YOUR_SUPABASE_")
);
const supabaseClient = supabaseConfigured
  ? window.supabase.createClient(supabaseConfig.url, supabaseConfig.anonKey)
  : null;

let properties = readStorage(STORAGE_KEYS.properties, null) || INITIAL_PROPERTIES.map(property => ({ ...property, published: true }));
let favorites = readStorage(STORAGE_KEYS.favorites, []);
let currentUser = null;
let availablePropertyIds = null;
let activeType = "All stays";
let activeAccountMode = "signin";
let selectedPropertyId = null;
let pendingBooking = null;
let toastTimer;

const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const money = amount => `KSh ${Number(amount).toLocaleString("en-KE")}`;
const propertyById = id => properties.find(property => property.id === id);

function showToast(message) {
  const toast = $("#toast");
  toast.textContent = message;
  toast.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("visible"), 2800);
}

function saveFavorites() { writeStorage(STORAGE_KEYS.favorites, favorites); }

function setupDateInputs() {
  const today = new Date();
  const localToday = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  $("#checkin-input").min = localToday;
  $("#checkout-input").min = localToday;
  $("#booking-checkin")?.setAttribute("min", localToday);
}

function buildCountySuggestions() {
  $("#destinations").innerHTML = COUNTIES.map(county => `<option value="${escapeHtml(county)}"></option>`).join("");
}

function renderCategories() {
  $("#category-list").innerHTML = PROPERTY_TYPES.map(type =>
    `<button class="category-button${type === activeType ? " active" : ""}" type="button" data-type="${escapeHtml(type)}">${escapeHtml(type)}</button>`
  ).join("");
}

function mapSupabaseProperty(row) {
  return {
    id: row.id,
    name: row.name,
    location: row.location,
    county: row.county,
    type: row.property_type,
    price: Number(row.price_per_night),
    bedrooms: Number(row.bedrooms),
    beds: Number(row.beds),
    bathrooms: Number(row.bathrooms),
    guests: Number(row.max_guests),
    floor: row.floor_number || "",
    image: row.image_url,
    description: row.description,
    amenities: row.amenities || [],
    checkin: row.check_in_time || "",
    checkout: row.check_out_time || "",
    rules: row.house_rules || "",
    published: row.published
  };
}

async function loadProperties() {
  if (!supabaseClient) {
    renderProperties();
    return;
  }
  const { data, error } = await supabaseClient
    .from("properties")
    .select("*")
    .eq("published", true)
    .order("featured", { ascending: false })
    .order("name");
  if (error) {
    console.error("Could not load published properties.", error);
    showToast("We couldn't load stays just now. Please refresh and try again.");
    properties = [];
  } else {
    properties = data.map(mapSupabaseProperty);
  }
  renderProperties();
}

async function findAvailablePropertyIds(checkin, checkout, guests) {
  if (!supabaseClient || !checkin || !checkout) {
    availablePropertyIds = null;
    return;
  }
  const { data, error } = await supabaseClient.rpc("search_available_properties", {
    p_check_in: checkin,
    p_check_out: checkout,
    p_guest_count: guests
  });
  if (error) {
    console.error("Could not search property availability.", error);
    availablePropertyIds = new Set();
    showToast("We couldn't check availability. Please try again.");
    return;
  }
  availablePropertyIds = new Set((data || []).map(result => result.property_id));
}

function renderProperties() {
  const destination = $("#destination-input").value.trim().toLowerCase();
  const checkin = $("#checkin-input").value;
  const checkout = $("#checkout-input").value;
  const guests = Number($("#guests-input").value || 1);
  const visible = properties.filter(property => {
    const typeMatches = activeType === "All stays" || property.type === activeType;
    const place = `${property.location} ${property.county}`.toLowerCase();
    const destinationMatches = !destination || place.includes(destination);
    const guestsMatch = Number(property.guests) >= guests;
    const isAvailable = !availablePropertyIds || availablePropertyIds.has(property.id);
    return property.published !== false && typeMatches && destinationMatches && guestsMatch && isAvailable;
  });

  $("#results-summary").textContent = visible.length
    ? `${visible.length} ${visible.length === 1 ? "stay" : "stays"} to explore${checkin && checkout ? " · availability is subject to host confirmation" : ""}`
    : "No stays match those details yet. Try another destination, date or guest count.";

  $("#property-grid").innerHTML = visible.length ? visible.map(property => `
    <article class="property-card" data-open-property="${escapeHtml(property.id)}" tabindex="0" role="button" aria-label="View ${escapeHtml(property.name)}">
      <div class="property-image-wrap">
        <img class="property-image" src="${escapeHtml(property.image)}" alt="${escapeHtml(property.name)}" loading="lazy">
        <span class="verified-tag">Reviewed stay</span>
        <button class="favorite-button${favorites.includes(property.id) ? " saved" : ""}" type="button" data-favorite="${escapeHtml(property.id)}" aria-label="${favorites.includes(property.id) ? "Remove from" : "Add to"} saved stays">${favorites.includes(property.id) ? "♥" : "♡"}</button>
      </div>
      <div class="property-meta">${escapeHtml(property.location)} <span class="dot">•</span> ${escapeHtml(property.type)}</div>
      <div class="property-title-row"><h3>${escapeHtml(property.name)}</h3><span class="property-price">${money(property.price)} <small>/ night</small></span></div>
      <p class="property-features">${Number(property.bedrooms)} bedrooms · ${Number(property.beds)} beds · ${Number(property.bathrooms)} bathrooms · Up to ${Number(property.guests)} guests</p>
    </article>
  `).join("") : `<div class="empty-state">Try a nearby county or clear one of your filters to see more stays.</div>`;
}

function openDialog(id) {
  const dialog = document.getElementById(id);
  if (!dialog.open) dialog.showModal();
}

function showProperty(id) {
  const property = propertyById(id);
  if (!property) return;
  selectedPropertyId = id;
  const details = $("#property-detail");
  details.innerHTML = `
    <img class="property-detail-image" src="${escapeHtml(property.image)}" alt="${escapeHtml(property.name)}">
    <div class="property-detail-body">
      <p class="eyebrow">${escapeHtml(property.type)} · Reviewed stay</p>
      <h2 id="property-title">${escapeHtml(property.name)}</h2>
      <p class="detail-location">${escapeHtml(property.location)}${property.floor ? ` · ${escapeHtml(property.floor)}` : ""}</p>
      <p class="detail-description">${escapeHtml(property.description)}</p>
      <div class="detail-facts">
        <span>${Number(property.bedrooms)} bedrooms</span><span>${Number(property.beds)} beds</span>
        <span>${Number(property.bathrooms)} bathrooms</span><span>Up to ${Number(property.guests)} guests</span>
      </div>
      <div class="detail-block"><h3>A few thoughtful comforts</h3><p>${(property.amenities || []).map(escapeHtml).join(" · ")}</p></div>
      <div class="detail-block"><h3>Good to know</h3><p>Check in ${escapeHtml(property.checkin || "Set with host")} · Check out ${escapeHtml(property.checkout || "Set with host")}<br>${escapeHtml(property.rules || "Please check with us for property-specific house rules.")}</p></div>
      <form id="booking-form">
        <div class="booking-fields">
          <label>Check in<input id="booking-checkin" name="checkin" type="date" value="${escapeHtml($("#checkin-input").value)}" required></label>
          <label>Check out<input id="booking-checkout" name="checkout" type="date" value="${escapeHtml($("#checkout-input").value)}" required></label>
          <label>Guests<select id="booking-guests" name="guests">${Array.from({ length: Math.min(8, Number(property.guests)) }, (_, index) => `<option value="${index + 1}" ${index === 1 ? "selected" : ""}>${index + 1} ${index === 0 ? "guest" : "guests"}</option>`).join("")}</select></label>
        </div>
        <p class="booking-note">Submitting does not confirm your dates. Our team checks with the host and may place a temporary hold while confirming availability. No payment is requested at this stage.</p>
        <div class="detail-actions"><span class="detail-rate">${money(property.price)} <small>/ night</small></span><button class="button button-green" type="submit">Request these dates <span aria-hidden="true">→</span></button></div>
      </form>
    </div>`;
  setupDateInputs();
  openDialog("property-dialog");
}

async function handleBookingSubmit(event) {
  event.preventDefault();
  const property = propertyById(selectedPropertyId);
  if (!property) return;
  const checkin = $("#booking-checkin").value;
  const checkout = $("#booking-checkout").value;
  const guests = Number($("#booking-guests").value);
  if (!checkin || !checkout || checkout <= checkin) {
    showToast("Choose a check-out date after check-in.");
    return;
  }
  if (new Date(`${checkin}T00:00:00`) < new Date(new Date().toDateString())) {
    showToast("Please choose an upcoming check-in date.");
    return;
  }
  if (!supabaseClient) {
    showToast("Online booking is being set up. Please try again later.");
    return;
  }
  pendingBooking = { propertyId: property.id, checkin, checkout, guests };
  if (!currentUser) {
    $("#property-dialog").close();
    activeAccountMode = "signup";
    updateAccountMode();
    $("#account-message").textContent = "Create an account to send your booking request.";
    openDialog("account-dialog");
    return;
  }
  await submitPendingBooking();
}

async function submitPendingBooking() {
  if (!pendingBooking || !currentUser) return;
  const property = propertyById(pendingBooking.propertyId);
  if (!property) {
    pendingBooking = null;
    showToast("This stay is no longer available.");
    return;
  }
  const { data: available, error: availabilityError } = await supabaseClient.rpc("is_property_available", {
    p_property_id: property.id,
    p_check_in: pendingBooking.checkin,
    p_check_out: pendingBooking.checkout,
    p_guest_count: pendingBooking.guests
  });
  if (availabilityError) {
    console.error("Could not check the property's availability.", availabilityError);
    showToast("We couldn't check these dates. Please try again.");
    return;
  }
  if (!available) {
    pendingBooking = null;
    showToast("Those dates are on hold or unavailable. Please choose different dates.");
    return;
  }
  const { error } = await supabaseClient.from("bookings").insert({
    property_id: property.id,
    check_in: pendingBooking.checkin,
    check_out: pendingBooking.checkout,
    guest_count: pendingBooking.guests
  });
  if (error) {
    console.error("Could not submit the booking request.", error);
    showToast("We couldn't submit this request. Please try again.");
    return;
  }
  pendingBooking = null;
  $("#property-dialog").close();
  $("#account-dialog").close();
  showToast("Request received. Your stay is pending availability checks; no payment is due yet.");
  renderProperties();
  await renderGuestDashboard();
  openDialog("dashboard-dialog");
}

function bookingStatusClass(status) {
  if (["CONFIRMED", "ACTIVE_STAY", "COMPLETED"].includes(status)) return "status-confirmed";
  if (["DECLINED", "CANCELLED", "UNAVAILABLE", "PAYMENT_EXPIRED"].includes(status)) return "status-declined";
  return "";
}

function bookingStatusLabel(status) {
  const labels = {
    PENDING: "PENDING REVIEW",
    PENDING_HOST_CONFIRMATION: "PENDING HOST CONFIRMATION",
    AWAITING_PAYMENT: "APPROVED / AWAITING PAYMENT",
    ACTIVE_STAY: "ACTIVE STAY",
    PAYMENT_EXPIRED: "PAYMENT EXPIRED"
  };
  return labels[status] || status;
}

async function handleGuestCheckin(bookingId, matchesListing) {
  const { error } = await supabaseClient.rpc("confirm_property_at_checkin", {
    p_booking_id: bookingId,
    p_matches_listing: matchesListing
  });
  if (error) {
    console.error("Could not record the check-in confirmation.", error);
    showToast("We couldn't record your check-in. Please contact support.");
    return;
  }
  await renderGuestDashboard();
  showToast(matchesListing ? "Thank you. Your confirmation has been recorded." : "We reported the mismatch for administrator review.");
}

async function renderGuestDashboard() {
  let userBookings = [];
  let bookingLoadError = "";
  if (currentUser && supabaseClient) {
    const { data, error } = await supabaseClient
      .from("bookings")
      .select("id, booking_reference, check_in, check_out, guest_count, status, gross_amount, payment_status, payment_reference, host_payout_status, guest_property_confirmed_at, mismatch_reported_at, property_name_snapshot, property:properties(name, location)")
      .order("created_at", { ascending: false });
    if (error) {
      console.error("Could not load the guest's bookings.", error);
      bookingLoadError = "Your bookings could not be loaded. Please try again.";
    } else {
      userBookings = data;
    }
  }
  const savedProperties = properties.filter(property => favorites.includes(property.id) && property.published !== false);
  const bookingMarkup = userBookings.length ? userBookings.map(booking => {
    const amount = Number(booking.gross_amount || 0);
    const propertyName = booking.property_name_snapshot || (booking.property && booking.property.name) || "Your stay";
    const status = bookingStatusLabel(booking.status);
    const canConfirmCheckin = ["CONFIRMED", "ACTIVE_STAY"].includes(booking.status);
    return `<article class="booking-row">
      <div class="booking-row-head"><div><h3>${escapeHtml(propertyName)}</h3><p>${escapeHtml(booking.check_in)} → ${escapeHtml(booking.check_out)} · ${Number(booking.guest_count)} guests · Ref ${escapeHtml(booking.booking_reference)}</p></div><span class="status-pill ${bookingStatusClass(booking.status)}">${escapeHtml(status)}</span></div>
      <p>${money(amount)} total${booking.status === "PENDING" || booking.status === "PENDING_HOST_CONFIRMATION" ? " · No payment is due while availability is being checked" : ""}</p>
      ${booking.status === "AWAITING_PAYMENT" ? `<p>Availability is confirmed. Nyumbani Stays will contact you with payment instructions.</p>` : ""}
      ${booking.payment_status === "VERIFIED" ? `<p>Payment verified${booking.payment_reference ? ` · Ref ${escapeHtml(booking.payment_reference)}` : ""}</p>` : ""}
      ${booking.mismatch_reported_at ? `<p>We've received your property report and sent it to our team for review.</p>` : ""}
      ${booking.host_payout_status ? `<p>Host payout: ${escapeHtml(booking.host_payout_status.replaceAll("_", " ").toLowerCase())}</p>` : ""}
      ${canConfirmCheckin && !booking.guest_property_confirmed_at && !booking.mismatch_reported_at ? `<div class="dashboard-actions"><button class="dashboard-action" type="button" data-checkin-confirm="${escapeHtml(booking.id)}">Confirm property at check-in</button><button class="dashboard-action" type="button" data-checkin-mismatch="${escapeHtml(booking.id)}">Report a mismatch</button></div>` : ""}
    </article>`;
  }).join("") : `<div class="empty-state">You don't have any booking requests yet. Find a stay that's right for you.</div>`;
  const savedMarkup = savedProperties.length
    ? `<div class="booking-list">${savedProperties.map(property => `<article class="booking-row"><div class="booking-row-head"><div><h3>${escapeHtml(property.name)}</h3><p>${escapeHtml(property.location)} · ${escapeHtml(property.type)} · ${money(property.price)} / night</p></div><button class="dashboard-action" type="button" data-open-property="${escapeHtml(property.id)}">View stay</button></div></article>`).join("")}</div>`
    : `<p class="booking-note">Tap the heart on a stay to save it here.</p>`;
  const accountName = currentUser && currentUser.user_metadata && currentUser.user_metadata.full_name
    ? currentUser.user_metadata.full_name
    : currentUser ? currentUser.email : "";
  $("#guest-bookings").innerHTML = `
    ${currentUser ? `<div class="dashboard-account"><span>Signed in as ${escapeHtml(accountName)}</span><button class="dashboard-action" type="button" data-signout>Sign out</button></div>` : ""}
    ${bookingLoadError ? `<p class="form-message" role="alert">${escapeHtml(bookingLoadError)}</p>` : ""}
    <h3 class="dashboard-subheading">My requests</h3><div class="booking-list">${bookingMarkup}</div>
    <h3 class="dashboard-subheading">Saved stays</h3>${savedMarkup}
    ${!supabaseClient ? `<p class="demo-disclaimer">Preview only: connect Supabase to create accounts and submit requests.</p>` : ""}`;
}

function updateAccountButton() {
  $("#account-button").textContent = currentUser ? "My account" : "Sign in";
}

function updateAccountMode() {
  const signup = activeAccountMode === "signup";
  $("#name-field").hidden = !signup;
  $("#confirm-password-field").hidden = !signup;
  $("#account-name").required = signup;
  $("#account-phone").required = signup;
  $("#account-confirm-password").required = signup;
  $("#account-title").textContent = signup ? "Make yourself at home." : "Your next stay starts here.";
  $("#account-submit").textContent = signup ? "Create account" : "Sign in";
  $("#account-password").autocomplete = signup ? "new-password" : "current-password";
  $("#account-confirm-password").autocomplete = "new-password";
  document.querySelectorAll("[data-account-mode]").forEach(button => {
    const active = button.dataset.accountMode === activeAccountMode;
    button.classList.toggle("active", active);
    button.setAttribute("aria-selected", String(active));
  });
}

async function handleAccountSubmit(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const email = String(formData.get("email") || "").trim().toLowerCase();
  const password = String(formData.get("password") || "");
  if (activeAccountMode === "signup" && password !== formData.get("confirmPassword")) {
    $("#account-message").textContent = "Your passwords don't match. Please check and try again.";
    return;
  }
  if (!email || password.length < 6) {
    $("#account-message").textContent = "Enter a valid email address and a password with at least 6 characters.";
    return;
  }
  if (!supabaseClient) {
    $("#account-message").textContent = "Secure accounts are not connected yet. Please try again later.";
    return;
  }
  if (activeAccountMode === "signup") {
    const { data, error } = await supabaseClient.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: String(formData.get("name") || "").trim(),
          phone: String(formData.get("phone") || "").trim()
        }
      }
    });
    if (error) {
      $("#account-message").textContent = error.message;
      return;
    }
    if (!data.session) {
      $("#account-message").textContent = "Please check your email to verify your account, then sign in to continue.";
      return;
    }
    currentUser = data.session.user;
  } else {
    const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password });
    if (error) {
      $("#account-message").textContent = error.message;
      return;
    }
    currentUser = data.user;
  }
  updateAccountButton();
  $("#account-message").textContent = "";
  if (pendingBooking) {
    await submitPendingBooking();
  } else {
    $("#account-dialog").close();
    const fullName = currentUser.user_metadata && currentUser.user_metadata.full_name;
    showToast(`Welcome${fullName ? `, ${fullName.split(" ")[0]}` : ""}.`);
    await renderGuestDashboard();
    openDialog("dashboard-dialog");
  }
}

function toggleFavorite(propertyId) {
  if (favorites.includes(propertyId)) {
    favorites = favorites.filter(id => id !== propertyId);
    showToast("Removed from your saved stays.");
  } else {
    favorites.push(propertyId);
    showToast("Added to your saved stays.");
  }
  saveFavorites();
  renderProperties();
  renderGuestDashboard();
}

async function init() {
  $("#year").textContent = new Date().getFullYear();
  $("#account-disclaimer").textContent = supabaseClient
    ? "Your account is used to manage booking requests and stay updates."
    : "Preview only: guest accounts and online booking are disabled until secure sign-in is connected.";
  buildCountySuggestions();
  renderCategories();
  updateAccountButton();
  setupDateInputs();

  $("#search-form").addEventListener("submit", async event => {
    event.preventDefault();
    const checkin = $("#checkin-input").value;
    const checkout = $("#checkout-input").value;
    if ((checkin && !checkout) || (!checkin && checkout) || (checkin && checkout <= checkin)) {
      showToast("Choose a check-out date after check-in.");
      return;
    }
    await findAvailablePropertyIds(checkin, checkout, Number($("#guests-input").value || 1));
    renderProperties();
    $("#stays").scrollIntoView({ behavior: "smooth" });
  });

  $("#category-list").addEventListener("click", event => {
    const button = event.target.closest("[data-type]");
    if (!button) return;
    activeType = button.dataset.type;
    renderCategories();
    renderProperties();
  });
  $("#property-grid").addEventListener("click", event => {
    const favoriteButton = event.target.closest("[data-favorite]");
    if (favoriteButton) {
      event.stopPropagation();
      toggleFavorite(favoriteButton.dataset.favorite);
      return;
    }
    const card = event.target.closest("[data-open-property]");
    if (card) showProperty(card.dataset.openProperty);
  });
  $("#property-grid").addEventListener("keydown", event => {
    const card = event.target.closest("[data-open-property]");
    if (card && (event.key === "Enter" || event.key === " ")) {
      event.preventDefault();
      showProperty(card.dataset.openProperty);
    }
  });
  $("#property-detail").addEventListener("submit", event => {
    if (event.target.id === "booking-form") {
      handleBookingSubmit(event).catch(error => {
        console.error("Could not submit the booking request.", error);
        showToast("We couldn't submit this request. Please try again.");
      });
    }
  });
  $("#property-detail").addEventListener("change", event => {
    if (event.target.id === "booking-checkin") {
      $("#booking-checkout").min = event.target.value;
      if ($("#booking-checkout").value && $("#booking-checkout").value <= event.target.value) {
        $("#booking-checkout").value = "";
      }
    }
  });
  $("#account-button").addEventListener("click", async () => {
    if (currentUser) {
      await renderGuestDashboard();
      openDialog("dashboard-dialog");
      return;
    }
    activeAccountMode = "signin";
    updateAccountMode();
    $("#account-message").textContent = "";
    openDialog("account-dialog");
  });
  $("#account-form").addEventListener("submit", event => {
    handleAccountSubmit(event).catch(error => {
      console.error("Could not complete the account action.", error);
      $("#account-message").textContent = "We couldn't complete this account action. Please try again.";
    });
  });
  document.querySelectorAll("[data-account-mode]").forEach(button => {
    button.addEventListener("click", () => {
      activeAccountMode = button.dataset.accountMode;
      $("#account-message").textContent = "";
      $("#account-confirm-password").value = "";
      updateAccountMode();
    });
  });
  $("#toggle-password").addEventListener("click", event => {
    const password = $("#account-password");
    const show = password.type === "password";
    password.type = show ? "text" : "password";
    $("#account-confirm-password").type = show ? "text" : "password";
    event.currentTarget.textContent = password.type === "password" ? "Show" : "Hide";
  });

  $("#guest-bookings").addEventListener("click", async event => {
    const signout = event.target.closest("[data-signout]");
    if (signout) {
      const { error } = await supabaseClient.auth.signOut();
      if (error) {
        console.error("Could not sign out.", error);
        showToast("We couldn't sign you out. Please try again.");
        return;
      }
      currentUser = null;
      updateAccountButton();
      $("#dashboard-dialog").close();
      showToast("You've signed out.");
      return;
    }
    const checkin = event.target.closest("[data-checkin-confirm]");
    if (checkin) {
      await handleGuestCheckin(checkin.dataset.checkinConfirm, true);
      return;
    }
    const mismatch = event.target.closest("[data-checkin-mismatch]");
    if (mismatch) {
      await handleGuestCheckin(mismatch.dataset.checkinMismatch, false);
      return;
    }
    const open = event.target.closest("[data-open-property]");
    if (open) {
      $("#dashboard-dialog").close();
      showProperty(open.dataset.openProperty);
    }
  });
  document.querySelectorAll("[data-close]").forEach(button => {
    button.addEventListener("click", () => document.getElementById(button.dataset.close).close());
  });
  document.querySelectorAll("dialog").forEach(dialog => {
    dialog.addEventListener("click", event => {
      if (event.target === dialog) dialog.close();
    });
  });

  if (supabaseClient) {
    supabaseClient.auth.onAuthStateChange((_event, session) => {
      currentUser = session ? session.user : null;
      updateAccountButton();
    });
    const { data, error } = await supabaseClient.auth.getSession();
    if (error) {
      console.error("Could not restore the guest session.", error);
      showToast("We couldn't restore your sign-in. Please sign in again.");
    } else {
      currentUser = data.session ? data.session.user : null;
      updateAccountButton();
    }
    await loadProperties();
  } else {
    renderProperties();
  }
}

init().catch(error => {
  console.error("Could not initialize Nyumbani Stays.", error);
  showToast("Nyumbani Stays could not finish loading. Please refresh the page.");
});
