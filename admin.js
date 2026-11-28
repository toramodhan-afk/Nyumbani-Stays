"use strict";

const config = window.NYUMBANI_SUPABASE_CONFIG;
const configured = Boolean(
  window.supabase &&
  config &&
  config.url.startsWith("https://") &&
  !config.url.includes("YOUR_PROJECT_ID") &&
  config.anonKey &&
  !config.anonKey.includes("YOUR_SUPABASE_")
);
const db = configured ? window.supabase.createClient(config.url, config.anonKey) : null;
const PROPERTY_TYPES = [
  "Hotels", "Apartments", "Entire homes", "Holiday homes", "Resorts",
  "Bed and breakfasts", "Villas", "Guest houses", "Homestays", "Cottages", "Studios"
];
const COUNTIES = [
  "Baringo", "Bomet", "Bungoma", "Busia", "Elgeyo-Marakwet", "Embu", "Garissa", "Homa Bay",
  "Isiolo", "Kajiado", "Kakamega", "Kericho", "Kiambu", "Kilifi", "Kirinyaga", "Kisii",
  "Kisumu", "Kitui", "Kwale", "Laikipia", "Lamu", "Machakos", "Makueni", "Mandera",
  "Marsabit", "Meru", "Migori", "Mombasa", "Murang'a", "Nairobi", "Nakuru", "Nandi",
  "Narok", "Nyamira", "Nyandarua", "Nyeri", "Samburu", "Siaya", "Taita-Taveta", "Tana River",
  "Tharaka-Nithi", "Trans Nzoia", "Turkana", "Uasin Gishu", "Vihiga", "Wajir", "West Pokot"
];
const $ = selector => document.querySelector(selector);
const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[character]);
const money = amount => `KSh ${Number(amount || 0).toLocaleString("en-KE")}`;
let currentUser = null;
let activeTab = "overview";
let properties = [];
let bookings = [];
let editingPropertyId = null;

function setLoginMessage(message, isError) {
  const element = $("#admin-login-message");
  element.textContent = message;
  element.classList.toggle("error", Boolean(isError));
}

function showAlert(message, type) {
  const alert = $("#admin-alert");
  alert.textContent = message;
  alert.className = `admin-alert${type ? ` ${type}` : ""}`;
  alert.hidden = false;
}

function clearAlert() {
  $("#admin-alert").hidden = true;
  $("#admin-alert").textContent = "";
}

function setLoggedOut(message) {
  currentUser = null;
  $("#admin-workspace").hidden = true;
  $("#admin-login").hidden = false;
  if (message) setLoginMessage(message, true);
}

async function verifyAdministrator(user) {
  if (!db || !user) {
    setLoggedOut("Sign in with an administrator account to continue.");
    return false;
  }
  const { data, error } = await db
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin")
    .maybeSingle();
  if (error) {
    console.error("Could not verify the administrator role.", error);
    const { error: signOutError } = await db.auth.signOut();
    if (signOutError) console.error("Could not clear the unverified administrator session.", signOutError);
    setLoggedOut("We couldn't verify administrator access. Please try again.");
    return false;
  }
  if (!data) {
    const { error: signOutError } = await db.auth.signOut();
    if (signOutError) console.error("Could not clear the unauthorised administrator session.", signOutError);
    setLoggedOut("This account is not authorised for administrator access.");
    return false;
  }
  currentUser = user;
  $("#admin-login").hidden = true;
  $("#admin-workspace").hidden = false;
  $("#admin-user-email").textContent = user.email || "";
  clearAlert();
  await loadAdminData();
  renderTab();
  return true;
}

async function loadAdminData() {
  const [propertyResult, bookingResult] = await Promise.all([
    db.from("properties").select("*").order("created_at", { ascending: false }),
    db.from("bookings")
      .select("*, property:properties(name, location), guest:profiles(full_name, phone)")
      .order("created_at", { ascending: false })
  ]);
  if (propertyResult.error || bookingResult.error) {
    const error = propertyResult.error || bookingResult.error;
    console.error("Could not load the administrator dashboard.", error);
    showAlert("Some administrator data could not be loaded. Check your Supabase policies and try again.", "error");
    return false;
  }
  properties = propertyResult.data || [];
  bookings = bookingResult.data || [];
  return true;
}

function statusLabel(status) {
  const labels = {
    PENDING: "Pending review",
    PENDING_HOST_CONFIRMATION: "Pending host confirmation",
    AWAITING_PAYMENT: "Approved · awaiting payment",
    CONFIRMED: "Confirmed",
    ACTIVE_STAY: "Active stay",
    COMPLETED: "Completed",
    UNAVAILABLE: "Unavailable",
    DECLINED: "Declined",
    CANCELLED: "Cancelled",
    PAYMENT_EXPIRED: "Payment expired"
  };
  return labels[status] || status;
}

function statusClass(status) {
  if (["CONFIRMED", "ACTIVE_STAY", "COMPLETED"].includes(status)) return "status-confirmed";
  if (["DECLINED", "CANCELLED", "UNAVAILABLE", "PAYMENT_EXPIRED"].includes(status)) return "status-declined";
  return "";
}

function dateLabel(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString("en-KE", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function bookingActions(booking) {
  const expiredHold = booking.hold_expires_at && new Date(booking.hold_expires_at) <= new Date();
  if (expiredHold && ["PENDING_HOST_CONFIRMATION", "AWAITING_PAYMENT"].includes(booking.status)) {
    return `<button class="admin-action-button danger" type="button" data-booking-action="release-expired" data-id="${escapeHtml(booking.id)}">Release expired hold</button>`;
  }
  if (booking.status === "PENDING") {
    return `<button class="admin-action-button primary" type="button" data-booking-action="place-hold" data-id="${escapeHtml(booking.id)}">Place 24-hour hold</button>
      <button class="admin-action-button danger" type="button" data-booking-action="decline" data-id="${escapeHtml(booking.id)}">Decline</button>`;
  }
  if (booking.status === "PENDING_HOST_CONFIRMATION") {
    return `<button class="admin-action-button primary" type="button" data-booking-action="host-available" data-id="${escapeHtml(booking.id)}">Host confirms availability</button>
      <button class="admin-action-button danger" type="button" data-booking-action="unavailable" data-id="${escapeHtml(booking.id)}">Mark unavailable</button>`;
  }
  if (booking.status === "AWAITING_PAYMENT") {
    return `<form class="inline-action-form" data-payment-form="${escapeHtml(booking.id)}">
      <input name="payment_reference" required maxlength="120" placeholder="Verified payment reference">
      <button class="admin-action-button primary" type="submit">Verify payment & confirm</button>
      <button class="admin-action-button danger" type="button" data-booking-action="payment-expired" data-id="${escapeHtml(booking.id)}">Expire request</button>
    </form>`;
  }
  if (booking.status === "CONFIRMED") {
    return `<button class="admin-action-button" type="button" data-booking-action="activate" data-id="${escapeHtml(booking.id)}">Mark active stay</button>
      <button class="admin-action-button danger" type="button" data-booking-action="cancel" data-id="${escapeHtml(booking.id)}">Cancel booking</button>`;
  }
  if (booking.status === "ACTIVE_STAY") {
    return `<button class="admin-action-button" type="button" data-booking-action="complete" data-id="${escapeHtml(booking.id)}">Mark completed</button>
      <button class="admin-action-button danger" type="button" data-booking-action="cancel" data-id="${escapeHtml(booking.id)}">Cancel booking</button>`;
  }
  return "";
}

function bookingCard(booking, showPayoutForm) {
  const propertyName = booking.property_name_snapshot || (booking.property && booking.property.name) || "Property";
  const propertyLocation = booking.property_location_snapshot || (booking.property && booking.property.location) || "";
  const guestName = booking.guest && booking.guest.full_name
    ? booking.guest.full_name
    : booking.guest_name_snapshot || "Guest";
  const guestEmail = booking.guest_email_snapshot || "";
  const guestPhone = booking.guest && booking.guest.phone ? booking.guest.phone : "";
  const payoutAction = booking.host_payout_status === "READY_TO_PAY" && !booking.mismatch_reported_at
    ? `<form class="inline-action-form" data-payout-form="${escapeHtml(booking.id)}">
        <input name="payout_reference" required maxlength="120" placeholder="Host transfer reference">
        <button class="admin-action-button primary" type="submit">Record host payout</button>
      </form>`
    : "";
  return `<article class="admin-card">
    <div class="admin-card-top">
      <div>
        <h3>${escapeHtml(propertyName)} · ${escapeHtml(guestName)}</h3>
        <p>Ref ${escapeHtml(booking.booking_reference)}${guestEmail ? ` · ${escapeHtml(guestEmail)}` : ""}${guestPhone ? ` · ${escapeHtml(guestPhone)}` : ""}</p>
        <p>${escapeHtml(propertyLocation)} · ${dateLabel(booking.check_in)} → ${dateLabel(booking.check_out)} · ${Number(booking.guest_count)} guests</p>
      </div>
      <span class="status-pill ${statusClass(booking.status)}">${escapeHtml(statusLabel(booking.status))}</span>
    </div>
    <p>Guest payment ${money(booking.gross_amount)} · Commission 10% ${money(booking.commission_amount)} · Host share 90% ${money(booking.host_amount)}</p>
    <p>Payment ${escapeHtml(String(booking.payment_status).replaceAll("_", " ").toLowerCase())}${booking.payment_reference ? ` · ${escapeHtml(booking.payment_reference)}` : ""} · Host payout ${escapeHtml(String(booking.host_payout_status).replaceAll("_", " ").toLowerCase())}${booking.payout_reference ? ` · ${escapeHtml(booking.payout_reference)}` : ""}${booking.payout_paid_at ? ` · paid ${new Date(booking.payout_paid_at).toLocaleDateString("en-KE")}` : ""}</p>
    ${booking.hold_expires_at && ["PENDING_HOST_CONFIRMATION", "AWAITING_PAYMENT"].includes(booking.status) ? `<p>Temporary hold expires ${new Date(booking.hold_expires_at).toLocaleString("en-KE")}</p>` : ""}
    ${booking.guest_property_confirmed_at ? `<p>Guest confirmed the property match at ${new Date(booking.guest_property_confirmed_at).toLocaleString("en-KE")}.</p>` : ""}
    ${booking.mismatch_reported_at ? `<p class="admin-report">Guest reported a possible property mismatch. Host payout is paused for review.</p>` : ""}
    ${showPayoutForm ? payoutAction : `<div class="admin-card-actions">${bookingActions(booking)}</div>`}
  </article>`;
}

function renderOverview() {
  const pending = bookings.filter(booking => ["PENDING", "PENDING_HOST_CONFIRMATION", "AWAITING_PAYMENT"].includes(booking.status)).length;
  const published = properties.filter(property => property.published).length;
  const confirmed = bookings.filter(booking => ["CONFIRMED", "ACTIVE_STAY"].includes(booking.status)).length;
  const payouts = bookings.filter(booking => ["AWAITING_CHECKIN_VERIFICATION", "READY_TO_PAY", "PAUSED_REVIEW"].includes(booking.host_payout_status)).length;
  const recent = bookings.slice(0, 5);
  return `<div class="admin-stats">
    <article class="admin-stat"><span class="admin-stat-label">Requests needing review</span><div class="admin-stat-value">${pending}</div></article>
    <article class="admin-stat"><span class="admin-stat-label">Published stays</span><div class="admin-stat-value">${published}</div></article>
    <article class="admin-stat"><span class="admin-stat-label">Confirmed / active</span><div class="admin-stat-value">${confirmed}</div></article>
    <article class="admin-stat"><span class="admin-stat-label">Payouts to review</span><div class="admin-stat-value">${payouts}</div></article>
  </div>
  <section class="admin-panel">
    <div class="admin-panel-heading"><div><h2>Recent booking requests</h2><p>Review dates, confirm with hosts and verify payment before confirming.</p></div><button class="admin-link-button" type="button" data-open-tab="bookings">View all →</button></div>
    <div class="admin-list">${recent.length ? recent.map(booking => bookingCard(booking, false)).join("") : `<div class="admin-empty">New guest requests will appear here.</div>`}</div>
  </section>`;
}

function renderBookingList(filter) {
  const filtered = filter ? bookings.filter(filter) : bookings;
  return filtered.length ? `<div class="admin-list">${filtered.map(booking => bookingCard(booking, false)).join("")}</div>`
    : `<div class="admin-empty">There are no requests in this section.</div>`;
}

function renderBookings() {
  const awaitingReview = bookings.filter(booking => ["PENDING", "PENDING_HOST_CONFIRMATION", "AWAITING_PAYMENT"].includes(booking.status));
  const otherBookings = bookings.filter(booking => !["PENDING", "PENDING_HOST_CONFIRMATION", "AWAITING_PAYMENT"].includes(booking.status));
  return `<section class="admin-panel">
    <div class="admin-panel-heading"><div><h2>Booking requests</h2><p>Place a temporary hold, confirm host availability, then verify payment before final confirmation.</p></div></div>
    ${awaitingReview.length ? `<div class="admin-list">${awaitingReview.map(booking => bookingCard(booking, false)).join("")}</div>` : `<div class="admin-empty">No booking requests need review.</div>`}
  </section>
  <section class="admin-panel">
    <div class="admin-panel-heading"><div><h2>Other bookings</h2><p>Confirmed, active, completed and closed booking records.</p></div></div>
    ${otherBookings.length ? `<div class="admin-list">${otherBookings.map(booking => bookingCard(booking, false)).join("")}</div>` : `<div class="admin-empty">No other booking records.</div>`}
  </section>`;
}

function renderPropertyForm(property) {
  const countyOptions = COUNTIES.map(county => `<option value="${escapeHtml(county)}" ${property && property.county === county ? "selected" : ""}>${escapeHtml(county)}</option>`).join("");
  const typeOptions = PROPERTY_TYPES.map(type => `<option value="${escapeHtml(type)}" ${property && property.property_type === type ? "selected" : ""}>${escapeHtml(type)}</option>`).join("");
  return `<form class="property-form" id="property-form">
    <input type="hidden" name="id" value="${escapeHtml(property ? property.id : "")}">
    <label class="wide">Property name<input name="name" value="${escapeHtml(property ? property.name : "")}" required maxlength="100"></label>
    <label>County<select name="county" required><option value="">Select county</option>${countyOptions}</select></label>
    <label>Town / area<input name="location" value="${escapeHtml(property ? property.location : "")}" required maxlength="120"></label>
    <label class="wide">Property type<select name="property_type" required><option value="">Select type</option>${typeOptions}</select></label>
    <label>Price per night (KSh)<input name="price_per_night" type="number" min="1" step="0.01" value="${escapeHtml(property ? property.price_per_night : "")}" required></label>
    <label>Maximum guests<input name="max_guests" type="number" min="1" value="${escapeHtml(property ? property.max_guests : "2")}" required></label>
    <label>Bedrooms<input name="bedrooms" type="number" min="0" value="${escapeHtml(property ? property.bedrooms : "1")}" required></label>
    <label>Beds<input name="beds" type="number" min="0" value="${escapeHtml(property ? property.beds : "1")}" required></label>
    <label>Bathrooms<input name="bathrooms" type="number" min="0" step="0.5" value="${escapeHtml(property ? property.bathrooms : "1")}" required></label>
    <label>Floor, if relevant<input name="floor_number" value="${escapeHtml(property ? property.floor_number : "")}" maxlength="40"></label>
    <label>Check-in time<input name="check_in_time" value="${escapeHtml(property ? property.check_in_time : "")}" placeholder="3:00 PM"></label>
    <label>Check-out time<input name="check_out_time" value="${escapeHtml(property ? property.check_out_time : "")}" placeholder="10:00 AM"></label>
    <label class="wide">Photo URL<input name="image_url" type="url" value="${escapeHtml(property ? property.image_url : "")}" placeholder="https://..." required></label>
    <label class="wide">Description<textarea name="description" required maxlength="3000">${escapeHtml(property ? property.description : "")}</textarea></label>
    <label class="wide">Amenities <span>(separate with commas)</span><textarea name="amenities" placeholder="Wi-Fi, Kitchen, Parking">${escapeHtml(property ? (property.amenities || []).join(", ") : "")}</textarea></label>
    <label class="wide">House rules<textarea name="house_rules">${escapeHtml(property ? property.house_rules : "")}</textarea></label>
    <button class="button button-green" type="submit">${property ? "Save property changes" : "Save as unpublished"}</button>
  </form>`;
}

function renderProperties() {
  const selected = editingPropertyId ? properties.find(property => property.id === editingPropertyId) : null;
  const rows = properties.map(property => `<article class="property-card-row">
    <div class="property-row-copy"><strong>${escapeHtml(property.name)}</strong><span>${escapeHtml(property.location)}, ${escapeHtml(property.county)} · ${escapeHtml(property.property_type)} · ${money(property.price_per_night)} / night</span></div>
    <div class="property-row-actions">
      <span class="property-visibility ${property.published ? "published" : "unpublished"}">${property.published ? "Published" : "Unpublished"}</span>
      <button type="button" data-property-action="edit" data-id="${escapeHtml(property.id)}">Edit</button>
      <button type="button" data-property-action="toggle" data-id="${escapeHtml(property.id)}">${property.published ? "Unpublish" : "Publish"}</button>
    </div>
  </article>`).join("");
  return `<div class="property-management">
    <section class="property-form-panel"><h2>${selected ? "Edit property" : "Add a property"}</h2><p>Only published and host-verified listings appear on the guest website.</p>${renderPropertyForm(selected)}</section>
    <div class="property-list-panel"><section class="admin-panel">
      <div class="admin-panel-heading"><div><h2>Property listings</h2><p>${properties.length} total listing${properties.length === 1 ? "" : "s"}</p></div></div>
      ${rows || `<div class="admin-empty">No listings yet. Add your first property for review.</div>`}
    </section></div>
  </div>`;
}

function renderPayouts() {
  const needsReview = bookings.filter(booking => ["AWAITING_CHECKIN_VERIFICATION", "READY_TO_PAY", "PAUSED_REVIEW"].includes(booking.host_payout_status));
  const paid = bookings.filter(booking => booking.host_payout_status === "PAID");
  return `<section class="admin-panel">
    <div class="admin-panel-heading"><div><h2>Host payouts</h2><p>Nyumbani retains 10%; the host receives 90% after guest check-in verification.</p></div></div>
    ${needsReview.length ? `<div class="admin-list">${needsReview.map(booking => bookingCard(booking, true)).join("")}</div>` : `<div class="admin-empty">No host payouts need review.</div>`}
  </section>
  ${paid.length ? `<section class="admin-panel"><div class="admin-panel-heading"><div><h2>Paid out</h2><p>Recorded host transfers.</p></div></div><div class="admin-list">${paid.map(booking => bookingCard(booking, false)).join("")}</div></section>` : ""}`;
}

function renderTab() {
  const pages = {
    overview: ["Overview", renderOverview],
    bookings: ["Booking requests", renderBookings],
    properties: ["Properties", renderProperties],
    payouts: ["Host payouts", renderPayouts]
  };
  const [title, renderer] = pages[activeTab];
  $("#admin-page-title").textContent = title;
  $("#admin-content").innerHTML = renderer();
  document.querySelectorAll("[data-admin-tab]").forEach(button => {
    button.classList.toggle("active", button.dataset.adminTab === activeTab);
  });
}

function bookingUpdatePayload(action, booking) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  if (action === "place-hold" && booking.status === "PENDING") {
    return { status: "PENDING_HOST_CONFIRMATION", hold_expires_at: expiresAt };
  }
  if (action === "host-available" && booking.status === "PENDING_HOST_CONFIRMATION") {
    return { status: "AWAITING_PAYMENT", payment_status: "AWAITING", hold_expires_at: expiresAt };
  }
  if (action === "decline" && booking.status === "PENDING") return { status: "DECLINED" };
  if (action === "unavailable" && booking.status === "PENDING_HOST_CONFIRMATION") return { status: "UNAVAILABLE" };
  if (action === "payment-expired" && booking.status === "AWAITING_PAYMENT") return { status: "PAYMENT_EXPIRED", payment_status: "NOT_REQUESTED" };
  if (action === "activate" && booking.status === "CONFIRMED") return { status: "ACTIVE_STAY" };
  if (action === "complete" && booking.status === "ACTIVE_STAY") return { status: "COMPLETED" };
  if (action === "cancel" && ["CONFIRMED", "ACTIVE_STAY"].includes(booking.status)) return { status: "CANCELLED" };
  return null;
}

async function updateBooking(bookingId, payload, successMessage) {
  const { data, error } = await db.from("bookings").update(payload).eq("id", bookingId).select("id").maybeSingle();
  if (error || !data) {
    console.error("Could not update the booking.", error);
    showAlert(error ? error.message : "The booking could not be updated.", "error");
    return false;
  }
  showAlert(successMessage, "success");
  await loadAdminData();
  renderTab();
  return true;
}

async function saveProperty(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const values = new FormData(form);
  const propertyId = String(values.get("id") || "");
  const payload = {
    name: String(values.get("name") || "").trim(),
    county: String(values.get("county") || ""),
    location: String(values.get("location") || "").trim(),
    property_type: String(values.get("property_type") || ""),
    price_per_night: Number(values.get("price_per_night")),
    max_guests: Number(values.get("max_guests")),
    bedrooms: Number(values.get("bedrooms")),
    beds: Number(values.get("beds")),
    bathrooms: Number(values.get("bathrooms")),
    floor_number: String(values.get("floor_number") || "").trim(),
    check_in_time: String(values.get("check_in_time") || "").trim(),
    check_out_time: String(values.get("check_out_time") || "").trim(),
    image_url: String(values.get("image_url") || "").trim(),
    description: String(values.get("description") || "").trim(),
    amenities: String(values.get("amenities") || "").split(",").map(value => value.trim()).filter(Boolean),
    house_rules: String(values.get("house_rules") || "").trim()
  };
  const result = propertyId
    ? await db.from("properties").update(payload).eq("id", propertyId).select("id").maybeSingle()
    : await db.from("properties").insert(payload).select("id").single();
  if (result.error || !result.data) {
    console.error("Could not save the property.", result.error);
    showAlert(result.error ? result.error.message : "The property could not be saved.", "error");
    return;
  }
  editingPropertyId = null;
  showAlert(propertyId ? "Property changes saved." : "Property saved as unpublished for review.", "success");
  await loadAdminData();
  renderTab();
}

async function recordPayment(event) {
  event.preventDefault();
  const bookingId = event.currentTarget.dataset.paymentForm;
  const reference = String(new FormData(event.currentTarget).get("payment_reference") || "").trim();
  if (!reference) return;
  await updateBooking(bookingId, {
    status: "CONFIRMED",
    payment_status: "VERIFIED",
    payment_reference: reference,
    payment_verified_at: new Date().toISOString()
  }, "Payment verified and booking confirmed.");
}

async function recordPayout(event) {
  event.preventDefault();
  const bookingId = event.currentTarget.dataset.payoutForm;
  const reference = String(new FormData(event.currentTarget).get("payout_reference") || "").trim();
  if (!reference) return;
  await updateBooking(bookingId, {
    host_payout_status: "PAID",
    payout_reference: reference
  }, "Host payout recorded.");
}

async function handleAdminClick(event) {
  const tab = event.target.closest("[data-admin-tab], [data-open-tab]");
  if (tab) {
    activeTab = tab.dataset.adminTab || tab.dataset.openTab;
    clearAlert();
    renderTab();
    return;
  }
  const bookingAction = event.target.closest("[data-booking-action]");
  if (bookingAction) {
    const booking = bookings.find(item => item.id === bookingAction.dataset.id);
    if (!booking) return;
    const payload = bookingUpdatePayload(bookingAction.dataset.bookingAction, booking);
    if (payload) {
      await updateBooking(booking.id, payload, "Booking record updated.");
    } else if (bookingAction.dataset.bookingAction === "release-expired") {
      await updateBooking(booking.id, { status: "PAYMENT_EXPIRED" }, "Expired hold released.");
    }
    return;
  }
  const propertyAction = event.target.closest("[data-property-action]");
  if (propertyAction) {
    const property = properties.find(item => item.id === propertyAction.dataset.id);
    if (!property) return;
    if (propertyAction.dataset.propertyAction === "edit") {
      editingPropertyId = property.id;
      renderTab();
    } else {
      const { error } = await db.from("properties")
        .update({ published: !property.published })
        .eq("id", property.id);
      if (error) {
        console.error("Could not change listing visibility.", error);
        showAlert(error.message, "error");
      } else {
        showAlert(`Listing ${property.published ? "unpublished" : "published"}.`, "success");
        await loadAdminData();
        renderTab();
      }
    }
  }
}

async function handleLogin(event) {
  event.preventDefault();
  if (!db) {
    setLoginMessage("Add your Supabase project URL and publishable key to supabase-config.js first.", true);
    return;
  }
  const email = String($("#admin-email").value || "").trim().toLowerCase();
  const password = $("#admin-password").value;
  $("#admin-login-submit").disabled = true;
  setLoginMessage("Verifying access…", false);
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  $("#admin-login-submit").disabled = false;
  if (error) {
    setLoginMessage(error.message, true);
    return;
  }
  await verifyAdministrator(data.user);
}

async function initAdmin() {
  if (!db) {
    setLoginMessage("Connect Supabase in supabase-config.js to enable administrator sign-in.", true);
    $("#admin-login-submit").disabled = true;
    return;
  }
  $("#admin-login-form").addEventListener("submit", event => {
    handleLogin(event).catch(error => {
      console.error("Could not sign in to the administrator portal.", error);
      setLoginMessage("We couldn't complete sign-in. Please try again.", true);
      $("#admin-login-submit").disabled = false;
    });
  });
  $("#admin-content").addEventListener("click", event => {
    handleAdminClick(event).catch(error => {
      console.error("Could not complete the administrator action.", error);
      showAlert("We couldn't complete that action. Please try again.", "error");
    });
  });
  $("#admin-content").addEventListener("submit", event => {
    if (event.target.id === "property-form") {
      saveProperty(event).catch(error => {
        console.error("Could not save the property.", error);
        showAlert("We couldn't save that property. Please try again.", "error");
      });
    } else if (event.target.matches("[data-payment-form]")) {
      recordPayment(event).catch(error => {
        console.error("Could not record payment verification.", error);
        showAlert("We couldn't record payment verification. Please try again.", "error");
      });
    } else if (event.target.matches("[data-payout-form]")) {
      recordPayout(event).catch(error => {
        console.error("Could not record the host payout.", error);
        showAlert("We couldn't record the payout. Please try again.", "error");
      });
    }
  });
  $("#admin-signout").addEventListener("click", async () => {
    const { error } = await db.auth.signOut();
    if (error) {
      console.error("Could not sign out the administrator.", error);
      showAlert("We couldn't sign you out. Please try again.", "error");
      return;
    }
    setLoggedOut("");
  });
  const { data, error } = await db.auth.getSession();
  if (error) {
    console.error("Could not restore the administrator session.", error);
    setLoginMessage("We couldn't restore your session. Please sign in again.", true);
    return;
  }
  if (data.session) {
    await verifyAdministrator(data.session.user);
  }
}

initAdmin().catch(error => {
  console.error("Could not initialize the administrator portal.", error);
  setLoginMessage("The administrator page could not finish loading. Refresh and try again.", true);
});
