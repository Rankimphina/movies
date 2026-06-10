// ─── CONFIG ──────────────────────────────────────────────────────
const API_KEY = "88325b2ffa15dff757309db5eb0f8a1a";
const BASE_URL = "https://api.themoviedb.org/3";
const IMG_URL = "https://image.tmdb.org/t/p/w500";
const BIG_IMG_URL = "https://image.tmdb.org/t/p/original";

const state = {
  movies: [],
  currentPage: 1,
  totalPages: 1,
  query: "",
  isSearching: false,
  mode: "popular"
};

const grid         = document.getElementById("grid");
const loading      = document.getElementById("loading");
const empty        = document.getElementById("empty");
const pagination   = document.getElementById("pagination");
const searchInput  = document.getElementById("search");
const searchBtn    = document.getElementById("search-btn");
const sectionTitle = document.getElementById("section-title");
const resultCount  = document.getElementById("result-count");
const heroTitle    = document.getElementById("hero-title");
const heroDesc     = document.getElementById("hero-desc");
const heroYear     = document.getElementById("hero-year");
const heroRating   = document.getElementById("hero-rating");
const heroBanner   = document.getElementById("hero");
const menuBtn      = document.getElementById("menu-btn");
const mobileMenu   = document.getElementById("mobile-menu");


// ─── MOBILE MENU ─────────────────────────────────────────────────
menuBtn.addEventListener("click", function() {
  if (mobileMenu.style.display === "flex") {
    mobileMenu.style.display = "none";
  } else {
    mobileMenu.style.display = "flex";
  }
});

function closeMobileMenu() {
  mobileMenu.style.display = "none";
}

document.getElementById("search-btn-mobile").addEventListener("click", function() {
  const query = document.getElementById("search-mobile").value.trim();
  if (query !== "") {
    searchInput.value = query;
    state.isSearching = true;
    state.query = query;
    goToPage(1);
    closeMobileMenu();
  }
});


// ─── NAV ─────────────────────────────────────────────────────────
function loadPopular() {
  state.isSearching = false;
  state.query = "";
  state.mode = "popular";
  searchInput.value = "";
  goToPage(1);
}

function loadTopRated() {
  state.isSearching = false;
  state.query = "";
  state.mode = "toprated";
  searchInput.value = "";
  goToPage(1);
}


// ─── LOCAL STORAGE ───────────────────────────────────────────────
function saveToStorage(key, data) {
  localStorage.setItem(key, JSON.stringify(data));
}

function getFromStorage(key) {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : null;
}


// ─── FETCH ───────────────────────────────────────────────────────
async function fetchMovies(page) {
  const endpoint = state.mode === "toprated"
    ? "/movie/top-rated"
    : "/movie/popular";

  const storageKey = state.mode + "_page_" + page;
  const cached = getFromStorage(storageKey);
  if (cached) {
    console.log("From storage:", storageKey);
    return cached;
  }

  const response = await fetch(BASE_URL + endpoint + "?api_key=" + API_KEY + "&page=" + page);
  const data = await response.json();

  saveToStorage(storageKey, data);
  console.log("From API:", storageKey);
  return data;
}

async function fetchSearchResults(query, page) {
  const storageKey = "search_" + query + "_page_" + page;
  const cached = getFromStorage(storageKey);
  if (cached) return cached;

  const response = await fetch(BASE_URL + "/search/movie?api_key=" + API_KEY + "&query=" + query + "&page=" + page);
  const data = await response.json();

  saveToStorage(storageKey, data);
  return data;
}

async function fetchTrailer(movieId) {
  const storageKey = "trailer_" + movieId;
  const cached = getFromStorage(storageKey);
  if (cached) return cached;

  const response = await fetch(BASE_URL + "/movie/" + movieId + "/videos?api_key=" + API_KEY);
  const data = await response.json();

  saveToStorage(storageKey, data);
  return data;
}


// ─── MOVIE CLASS ─────────────────────────────────────────────────
class Movie {
  constructor(id, title, description, poster, backdrop, year, rating) {
    this.id = id;
    this.title = title;
    this.description = description;
    this.poster = poster;
    this.backdrop = backdrop;
    this.year = year;
    this.rating = rating;
  }

  toCard() {
    const poster = this.poster
      ? IMG_URL + this.poster
      : "https://via.placeholder.com/160x240?text=No+Image";

    const card = document.createElement("div");
    card.className = "movie-card";
    card.innerHTML =
      '<img src="' + poster + '" alt="' + this.title + '" />'
      + '<div class="info">'
      + '<h4>' + this.title + '</h4>'
      + '<p>⭐ ' + this.rating + ' &nbsp;|&nbsp; ' + this.year + '</p>'
      + '</div>';

    const movieId = this.id;
    card.addEventListener("click", function() {
      openModal(movieId);
    });

    return card;
  }
}


// ─── ARRAY METHODS ───────────────────────────────────────────────
function buildMovieObjects(results) {
  return results.map(function(item) {
    return new Movie(
      item.id,
      item.title,
      item.overview || "No description available.",
      item.poster_path,
      item.backdrop_path,
      item.release_date ? item.release_date.slice(0, 4) : "N/A",
      item.vote_average ? item.vote_average.toFixed(1) : "N/A"
    );
  });
}

function buildGrid(movies) {
  grid.innerHTML = "";
  movies.forEach(function(movie) {
    grid.appendChild(movie.toCard());
  });
}

function findMovieById(id) {
  return state.movies.find(function(movie) {
    return movie.id === id;
  });
}

function filterMoviesWithPoster(movies) {
  return movies.filter(function(movie) {
    return movie.poster !== null;
  });
}


// ─── HERO ────────────────────────────────────────────────────────
function setHero(movie) {
  heroTitle.textContent = movie.title;
  heroDesc.textContent = movie.description;
  heroYear.textContent = movie.year;
  heroRating.textContent = "⭐ " + movie.rating;

  if (movie.backdrop) {
    heroBanner.style.backgroundImage =
      "linear-gradient(to top, #030712 30%, transparent 100%), " +
      "linear-gradient(to right, #030712 20%, transparent 60%), " +
      "url(" + BIG_IMG_URL + movie.backdrop + ")";
    heroBanner.style.backgroundSize = "cover";
    heroBanner.style.backgroundPosition = "center";
  }
}


// ─── RENDER ──────────────────────────────────────────────────────
function showLoading() {
  loading.style.display = "block";
  loading.textContent = "Loading movies...";
  grid.innerHTML = "";
  empty.style.display = "none";
  pagination.innerHTML = "";
}

function showMovies(movies) {
  loading.style.display = "none";

  if (movies.length === 0) {
    grid.innerHTML = "";
    empty.style.display = "block";
    return;
  }

  empty.style.display = "none";
  buildGrid(movies);
}


// ─── PAGINATION ──────────────────────────────────────────────────
function buildPagination(currentPage, totalPages) {
  pagination.innerHTML = "";

  const start = Math.max(1, currentPage - 2);
  const end = Math.min(totalPages, start + 4);

  if (currentPage > 1) {
    const prev = document.createElement("button");
    prev.className = "page-btn";
    prev.textContent = "← Prev";
    prev.addEventListener("click", function() { goToPage(currentPage - 1); });
    pagination.appendChild(prev);
  }

  for (let i = start; i <= end; i++) {
    const btn = document.createElement("button");
    btn.className = i === currentPage ? "page-btn active" : "page-btn";
    btn.textContent = i;
    (function(p) {
      btn.addEventListener("click", function() { goToPage(p); });
    })(i);
    pagination.appendChild(btn);
  }

  if (currentPage < totalPages) {
    const next = document.createElement("button");
    next.className = "page-btn";
    next.textContent = "Next →";
    next.addEventListener("click", function() { goToPage(currentPage + 1); });
    pagination.appendChild(next);
  }
}


// ─── GO TO PAGE ──────────────────────────────────────────────────
async function goToPage(page) {
  showLoading();
  state.currentPage = page;
  window.scrollTo({ top: 400, behavior: "smooth" });

  let data;

  try {
    if (state.isSearching) {
      data = await fetchSearchResults(state.query, page);
      sectionTitle.textContent = 'Results for "' + state.query + '"';
    } else {
      data = await fetchMovies(page);
      sectionTitle.textContent = state.mode === "toprated" ? "Top Rated Movies" : "Popular Movies";
    }
  } catch (error) {
    loading.textContent = "Something went wrong. Check your connection.";
    console.log("Error:", error);
    return;
  }

  if (!data || !data.results) {
    loading.textContent = "Something went wrong. Please try again.";
    console.log("Bad data:", data);
    return;
  }

  state.totalPages = Math.min(data.total_pages, 20);
  resultCount.textContent = data.total_results + " movies found";

  const allMovies = buildMovieObjects(data.results);
  state.movies = filterMoviesWithPoster(allMovies);

  showMovies(state.movies);
  buildPagination(state.currentPage, state.totalPages);

  if (state.movies.length > 0) {
    setHero(state.movies[0]);
  }
}


// ─── SEARCH ──────────────────────────────────────────────────────
async function handleSearch() {
  const query = searchInput.value.trim();

  if (query === "") {
    state.isSearching = false;
    state.query = "";
    state.mode = "popular";
    goToPage(1);
    return;
  }

  state.isSearching = true;
  state.query = query;
  goToPage(1);
}

searchBtn.addEventListener("click", handleSearch);
searchInput.addEventListener("keydown", function(e) {
  if (e.key === "Enter") handleSearch();
});


// ─── TRAILER ─────────────────────────────────────────────────────
async function watchTrailer(movieId) {
  const data = await fetchTrailer(movieId);

  const trailers = data.results.filter(function(video) {
    return video.site === "YouTube" && video.type === "Trailer";
  });

  if (trailers.length === 0) {
    alert("No trailer available for this movie.");
    return;
  }

  const trailer = trailers[0];
  window.open("https://www.youtube.com/watch?v=" + trailer.key, "_blank");
}


// ─── MODAL ───────────────────────────────────────────────────────
function openModal(id) {
  const movie = findMovieById(id);
  if (!movie) return;

  const poster = movie.poster
    ? IMG_URL + movie.poster
    : "https://via.placeholder.com/540x280?text=No+Image";

  // overlay
  const modal = document.createElement("div");
  modal.id = "modal";
  modal.style.position = "fixed";
  modal.style.inset = "0";
  modal.style.top = "0";
  modal.style.left = "0";
  modal.style.width = "100%";
  modal.style.height = "100%";
  modal.style.background = "rgba(0,0,0,0.85)";
  modal.style.zIndex = "9999";
  modal.style.display = "flex";
  modal.style.alignItems = "center";
  modal.style.justifyContent = "center";
  modal.style.padding = "20px";
  modal.style.boxSizing = "border-box";

  // box
  const box = document.createElement("div");
  box.style.background = "#111827";
  box.style.border = "1px solid #374151";
  box.style.borderRadius = "16px";
  box.style.maxWidth = "500px";
  box.style.width = "100%";
  box.style.overflow = "hidden";

  // image
  const img = document.createElement("img");
  img.src = poster;
  img.alt = movie.title;
  img.style.width = "100%";
  img.style.height = "260px";
  img.style.objectFit = "cover";

  // body
  const body = document.createElement("div");
  body.style.padding = "24px";

  // title
  const title = document.createElement("h2");
  title.textContent = movie.title;
  title.style.fontSize = "1.4rem";
  title.style.fontWeight = "700";
  title.style.marginBottom = "8px";
  title.style.color = "#ffffff";

  // meta
  const meta = document.createElement("div");
  meta.style.display = "flex";
  meta.style.gap = "16px";
  meta.style.marginBottom = "12px";
  meta.style.color = "#a855f7";
  meta.style.fontSize = "0.85rem";
  meta.innerHTML = "<span>📅 " + movie.year + "</span><span>⭐ " + movie.rating + "</span>";

  // description
  const desc = document.createElement("p");
  desc.textContent = movie.description;
  desc.style.color = "#9ca3af";
  desc.style.fontSize = "0.875rem";
  desc.style.lineHeight = "1.6";
  desc.style.marginBottom = "20px";

  // buttons row
  const btnRow = document.createElement("div");
  btnRow.style.display = "flex";
  btnRow.style.gap = "12px";

  // trailer button
  const trailerBtn = document.createElement("button");
  trailerBtn.textContent = "🎬 Watch Trailer";
  trailerBtn.style.background = "#a855f7";
  trailerBtn.style.color = "#ffffff";
  trailerBtn.style.border = "none";
  trailerBtn.style.padding = "10px 20px";
  trailerBtn.style.borderRadius = "8px";
  trailerBtn.style.fontSize = "0.875rem";
  trailerBtn.style.cursor = "pointer";
  trailerBtn.addEventListener("click", function() {
    watchTrailer(movie.id);
  });

  // close button
  const closeBtn = document.createElement("button");
  closeBtn.textContent = "Close";
  closeBtn.style.background = "#374151";
  closeBtn.style.color = "#ffffff";
  closeBtn.style.border = "none";
  closeBtn.style.padding = "10px 20px";
  closeBtn.style.borderRadius = "8px";
  closeBtn.style.fontSize = "0.875rem";
  closeBtn.style.cursor = "pointer";
  closeBtn.addEventListener("click", closeModal);

  // put it all together
  btnRow.appendChild(trailerBtn);
  btnRow.appendChild(closeBtn);
  body.appendChild(title);
  body.appendChild(meta);
  body.appendChild(desc);
  body.appendChild(btnRow);
  box.appendChild(img);
  box.appendChild(body);
  modal.appendChild(box);
  document.body.appendChild(modal);

  // close when clicking outside
  modal.addEventListener("click", function(e) {
    if (e.target === modal) closeModal();
  });
}

function closeModal() {
  const modal = document.getElementById("modal");
  if (modal) document.body.removeChild(modal);
}


// ─── START ───────────────────────────────────────────────────────
goToPage(1);