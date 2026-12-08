
import { useEffect, useState } from "react";
import axios from "axios";
import {
  Search, Film, Heart, Star, X, ChevronLeft,
  ChevronRight, Clapperboard, Calendar, Clock,
  Bookmark, LoaderCircle, AlertCircle
} from "lucide-react";
import "./App.css";

const API_KEY = import.meta.env.VITE_OMDB_API_KEY;
const API_URL = "https://www.omdbapi.com/";

function App() {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);

  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("movieFavorites")) || [];
    } catch {
      return [];
    }
  });

  const [activeTab, setActiveTab] = useState("all");
  const [selectedFavorite, setSelectedFavorite] = useState("");
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 500);

    return () => clearTimeout(timer);
  }, [search]);

  // Save favorites in localStorage
  useEffect(() => {
    localStorage.setItem("movieFavorites", JSON.stringify(favorites));
  }, [favorites]);

 // Fetch movies from OMDb
useEffect(() => {
  if (!API_KEY || !debouncedSearch) {
    setMovies([]);
    setTotalResults(0);
    setLoading(false);

    setError(
      !API_KEY
        ? "Please add your OMDb API key in the .env file."
        : ""
    );

    return;
  }

  const controller = new AbortController();

  const fetchMovies = async () => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(API_URL, {
        params: {
          apikey: API_KEY,
          s: debouncedSearch,
          type: "movie",
          page: page,
        },
        signal: controller.signal,
        timeout: 10000,
      });

      if (response.data.Response === "True") {
        setMovies(response.data.Search || []);
        setTotalResults(
          Number(response.data.totalResults) || 0
        );
        setError("");
      } else {
        setMovies([]);
        setTotalResults(0);
        setError(response.data.Error || "No movies found.");
      }
    } catch (err) {
      if (err.code !== "ERR_CANCELED") {
        setMovies([]);
        setTotalResults(0);

        setError(
          err.response?.data?.Error ||
          (err.code === "ECONNABORTED"
            ? "Request timed out. Please try again."
            : "Unable to fetch movies. Check your internet connection.")
        );

        console.error("API ERROR:", err);
      }
    } finally {
      if (!controller.signal.aborted) {
        setLoading(false);
      }
    }
  };

  fetchMovies();

  return () => controller.abort();
}, [debouncedSearch, page]);

  // Add / Remove favorite
  const toggleFavorite = (movie) => {
    const exists = favorites.some(
      (item) => item.imdbID === movie.imdbID
    );

    if (exists) {
      setFavorites((prev) =>
        prev.filter((item) => item.imdbID !== movie.imdbID)
      );

      if (selectedFavorite === movie.imdbID) {
        setSelectedFavorite("");
      }
    } else {
      setFavorites((prev) => [...prev, movie]);
    }
  };

  const isFavorite = (id) =>
    favorites.some((movie) => movie.imdbID === id);

  // Movie details
 const openDetails = async (movie) => {
  setSelectedMovie(null);
  setDetailsError("");
  setDetailsLoading(true);

  try {
    const response = await axios.get(API_URL, {
      params: {
        apikey: API_KEY,
        i: movie.imdbID,
        plot: "full",
      },
      timeout: 10000,
    });

    if (response.data.Response === "True") {
      setSelectedMovie(response.data);
    } else {
      setDetailsError(
        response.data.Error || "Details not available."
      );
    }
  } catch (err) {
    setDetailsError(
      err.response?.data?.Error ||
      err.message ||
      "Unable to load movie details."
    );
  } finally {
    setDetailsLoading(false);
  }
};
  const displayedMovies =
    activeTab === "favorites" ? favorites : movies;

  const totalPages = Math.ceil(totalResults / 10);

  const selectFavorite = (id) => {
    setSelectedFavorite(id);
    const movie = favorites.find((item) => item.imdbID === id);
    if (movie) openDetails(movie);
  };

  return (
    <div className="app">
      <header className="navbar">
        <div className="nav-inner">
          <a href="#" className="logo">
            <span className="logo-icon"><Film size={25} /></span>
            <span>Cine<span className="logo-highlight">Scope</span></span>
          </a>

          <div className="nav-tag">
            <Clapperboard size={16} />
            MOVIE DISCOVERY
          </div>

          <button
            className="favorite-nav"
            onClick={() => setActiveTab("favorites")}
          >
            <Heart size={17} />
            <span>My Watchlist</span>
            <span className="fav-count">{favorites.length}</span>
          </button>
        </div>
      </header>

      <main>
        <section className="hero">
          <div className="hero-content">
            <span className="eyebrow">
              <span className="live-dot"></span>
              YOUR PERSONAL MOVIE UNIVERSE
            </span>

            <h1>
              Discover Your Next
              <br />
              <span>Favourite Movie.</span>
            </h1>

            <p>
              Explore movies, discover stories and create
              your own personal watchlist.
            </p>

            <div className="search-box">
              <Search size={21} />
              <input
                type="search"
                value={search}
                placeholder="Search movies by title..."
                onChange={(e) => {
                  setSearch(e.target.value);
                  setActiveTab("all");
                }}
              />
              {search && (
                <button
                  className="clear-search"
                  onClick={() => setSearch("")}
                  aria-label="Clear search"
                >
                  <X size={19} />
                </button>
              )}
            </div>

            <div className="search-hint">
              <span>Trending searches:</span>
              {["Avengers", "Batman", "Avatar", "Titanic"].map((term) => (
                <button
                  key={term}
                  onClick={() => {
                    setSearch(term);
                    setActiveTab("all");
                  }}
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="content-section">
          <div className="section-top">
            <div>
              <span className="section-label">EXPLORE COLLECTION</span>
              <h2>
                {activeTab === "favorites" ? "My Watchlist" : "Movie Collection"}
              </h2>
              <p>
                {activeTab === "favorites"
                  ? "Your personally selected favourite movies."
                  : debouncedSearch
                    ? `Results for "${debouncedSearch}"`
                    : "Search for a movie to discover its details."}
              </p>
            </div>

            <div className="tab-buttons">
              <button
                className={activeTab === "all" ? "active" : ""}
                onClick={() => setActiveTab("all")}
              >
                <Film size={16} /> All Movies
              </button>
              <button
                className={activeTab === "favorites" ? "active" : ""}
                onClick={() => setActiveTab("favorites")}
              >
                <Heart size={16} /> Favorites ({favorites.length})
              </button>
            </div>
          </div>

          {favorites.length > 0 && (
            <div className="favorite-selector">
              <Bookmark size={18} />
              <label htmlFor="favorite-select">
                Select from favorites:
              </label>
              <select
                id="favorite-select"
                value={selectedFavorite}
                onChange={(e) => selectFavorite(e.target.value)}
              >
                <option value="">Choose a saved movie</option>
                {favorites.map((movie) => (
                  <option key={movie.imdbID} value={movie.imdbID}>
                    {movie.Title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {loading && activeTab === "all" && (
            <div className="status-message">
              <LoaderCircle className="spinner" size={36} />
              <h3>Finding amazing movies...</h3>
              <p>Please wait while we search.</p>
            </div>
          )}

          {!loading && error && activeTab === "all" && (
            <div className="status-message error-message">
              <AlertCircle size={38} />
              <h3>Something went wrong</h3>
              <p>{error}</p>
            </div>
          )}

          {!loading && !error && displayedMovies.length === 0 && (
            <div className="empty-state">
              <div className="empty-icon">
                {activeTab === "favorites" ? (
                  <Heart size={35} />
                ) : (
                  <Search size={35} />
                )}
              </div>
              <h3>
                {activeTab === "favorites"
                  ? "Your watchlist is empty"
                  : "No movies to display"}
              </h3>
              <p>
                {activeTab === "favorites"
                  ? "Search movies and add your favourites here."
                  : "Enter a movie title in the search box above."}
              </p>
              {activeTab === "favorites" && (
                <button
                  className="primary-button"
                  onClick={() => setActiveTab("all")}
                >
                  Explore Movies
                </button>
              )}
            </div>
          )}

          {!loading && !error && displayedMovies.length > 0 && (
            <>
              <div className="movie-grid">
                {displayedMovies.map((movie) => (
                  <article className="movie-card" key={movie.imdbID}>
                    <div
                      className="poster-container"
                      onClick={() => openDetails(movie)}
                    >
                      {movie.Poster && movie.Poster !== "N/A" ? (
                        <img
                          src={movie.Poster}
                          alt={movie.Title}
                          loading="lazy"
                        />
                      ) : (
                        <div className="poster-placeholder">
                          <Film size={48} />
                          <span>No Poster Available</span>
                        </div>
                      )}

                      <span className="year-tag">{movie.Year}</span>
                      <div className="poster-overlay">
                        <span>View Details</span>
                      </div>
                    </div>

                    <div className="movie-info">
                      <h3 title={movie.Title}>{movie.Title}</h3>
                      <div className="movie-meta">
                        <span>
                          <Calendar size={14} /> {movie.Year}
                        </span>
                        <span className="movie-type">{movie.Type}</span>
                      </div>

                      <div className="card-actions">
                        <button
                          className="details-button"
                          onClick={() => openDetails(movie)}
                        >
                          View Details
                        </button>
                        <button
                          className={`heart-button ${
                            isFavorite(movie.imdbID) ? "selected" : ""
                          }`}
                          onClick={() => toggleFavorite(movie)}
                          aria-label="Toggle favorite"
                        >
                          <Heart
                            size={19}
                            fill={
                              isFavorite(movie.imdbID)
                                ? "currentColor"
                                : "none"
                            }
                          />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {activeTab === "all" && totalPages > 1 && (
                <div className="pagination">
                  <button
                    disabled={page === 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    <ChevronLeft size={18} /> Previous
                  </button>

                  <span>
                    Page <strong>{page}</strong> of{" "}
                    <strong>{totalPages}</strong>
                  </span>

                  <button
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next <ChevronRight size={18} />
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>

      <footer>
        <a href="#" className="footer-logo">
          <Film size={19} /> CineScope
        </a>
        <p>Discover stories. Explore cinema. Save your favourites.</p>
        <span>© 2026 CineScope. Movie data powered by OMDb API.</span>
      </footer>

      {(detailsLoading || selectedMovie || detailsError) && (
        <div
          className="modal-backdrop"
          onClick={() => {
            setSelectedMovie(null);
            setDetailsError("");
          }}
        >
          <div
            className="movie-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="modal-close"
              onClick={() => {
                setSelectedMovie(null);
                setDetailsError("");
              }}
            >
              <X size={23} />
            </button>

            {detailsLoading ? (
              <div className="status-message">
                <LoaderCircle className="spinner" size={38} />
                <h3>Loading movie details...</h3>
              </div>
            ) : detailsError ? (
              <div className="status-message error-message">
                <AlertCircle size={35} />
                <h3>Unable to load details</h3>
                <p>{detailsError}</p>
              </div>
            ) : selectedMovie && (
              <div className="details-layout">
                <div className="details-poster">
                  {selectedMovie.Poster !== "N/A" ? (
                    <img src={selectedMovie.Poster} alt={selectedMovie.Title} />
                  ) : (
                    <Film size={55} />
                  )}
                </div>

                <div className="details-content">
                  <span className="section-label">MOVIE INFORMATION</span>
                  <h2>{selectedMovie.Title}</h2>

                  <div className="detail-tags">
                    <span>{selectedMovie.Year}</span>
                    <span>{selectedMovie.Rated}</span>
                    <span>{selectedMovie.Runtime}</span>
                  </div>

                  <div className="rating-row">
                    <Star size={21} fill="currentColor" />
                    <strong>
                      {selectedMovie.imdbRating &&
                      selectedMovie.imdbRating !== "N/A"
                        ? selectedMovie.imdbRating
                        : "Not rated"}
                    </strong>
                    <span>IMDb Rating</span>
                  </div>

                  <p className="detail-plot">
                    {selectedMovie.Plot}
                  </p>

                  <div className="detail-list">
                    <p><strong>Genre:</strong> {selectedMovie.Genre}</p>
                    <p><strong>Director:</strong> {selectedMovie.Director}</p>
                    <p><strong>Actors:</strong> {selectedMovie.Actors}</p>
                    <p><strong>Released:</strong> {selectedMovie.Released}</p>
                    <p><strong>Language:</strong> {selectedMovie.Language}</p>
                  </div>

                  <button
                    className={`primary-button ${
                      isFavorite(selectedMovie.imdbID) ? "saved" : ""
                    }`}
                    onClick={() => toggleFavorite(selectedMovie)}
                  >
                    <Heart
                      size={18}
                      fill={
                        isFavorite(selectedMovie.imdbID)
                          ? "currentColor"
                          : "none"
                      }
                    />
                    {isFavorite(selectedMovie.imdbID)
                      ? "Remove from Favorites"
                      : "Add to Favorites"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
