import { createPortal } from "react-dom";
import { useState, useEffect } from "react";
import { getLatLonFromCity, getWeatherForDate } from "./utils/weatherService";
import {
  getTimezoneFromCity,
  calculateTimeDifference,
  getJetLagSeverity,
  suggestArrivalBufferDays,
} from "./utils/timezoneService";
import {
  getRestaurantRecommendations,
  getAccommodationRecommendations,
  getActivityRecommendations,
  getItineraryRecommendations,
} from "./utils/geminiService";
import GeminiModal from "./GeminiModal";

const ExpandedView = ({ meetingResults, onClose }) => {
  if (!meetingResults) return null;

  const [weather, setWeather] = useState(null);
  const [jetLagData, setJetLagData] = useState(null);
  const [geminiModalOpen, setGeminiModalOpen] = useState(false);
  const [geminiModalTitle, setGeminiModalTitle] = useState("");
  const [geminiModalContent, setGeminiModalContent] = useState("");
  const [geminiLoading, setGeminiLoading] = useState(false);

  // Handlers for Gemini recommendations
  const handleGenerateItinerary = async () => {
    const city = meetingResults.event_location;
    const startDate = meetingResults.event_dates.start;
    const endDate = meetingResults.event_dates.end;

    // Calculate meeting duration hours (estimate based on average travel hours or use a default)
    // We'll use average travel hours as a proxy, but typically use 6 hours for business meetings
    const meetingDurationHours = 6;

    setGeminiModalTitle(`Travel Itinerary - ${city}`);
    setGeminiModalContent("");
    setGeminiModalOpen(true);
    setGeminiLoading(true);

    try {
      const itinerary = await getItineraryRecommendations(
        city,
        startDate,
        endDate,
        meetingDurationHours
      );
      setGeminiModalContent(itinerary);
    } catch (error) {
      console.error("Error fetching itinerary:", error);
      // Show the actual error message to help debug
      setGeminiModalContent(
        `Sorry, we couldn't generate an itinerary at this time.\n\nError: ${error.message}\n\nPlease check the console for more details.`
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleFindRestaurants = async () => {
    const city = meetingResults.event_location;
    setGeminiModalTitle(`Restaurant Recommendations - ${city}`);
    setGeminiModalContent("");
    setGeminiModalOpen(true);
    setGeminiLoading(true);

    try {
      const recommendations = await getRestaurantRecommendations(city);
      setGeminiModalContent(recommendations);
    } catch (error) {
      console.error("Error fetching restaurant recommendations:", error);
      // Show the actual error message to help debug
      setGeminiModalContent(
        `Sorry, we couldn't fetch restaurant recommendations at this time.\n\nError: ${error.message}\n\nPlease check the console for more details.`
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleFindActivities = async () => {
    const city = meetingResults.event_location;
    setGeminiModalTitle(`Activity Recommendations - ${city}`);
    setGeminiModalContent("");
    setGeminiModalOpen(true);
    setGeminiLoading(true);

    try {
      const recommendations = await getActivityRecommendations(city);
      setGeminiModalContent(recommendations);
    } catch (error) {
      console.error("Error fetching activity recommendations:", error);
      // Show the actual error message to help debug
      setGeminiModalContent(
        `Sorry, we couldn't fetch activity recommendations at this time.\n\nError: ${error.message}\n\nPlease check the console for more details.`
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  const handleFindAccommodations = async () => {
    const city = meetingResults.event_location;
    setGeminiModalTitle(`Accommodation Recommendations - ${city}`);
    setGeminiModalContent("");
    setGeminiModalOpen(true);
    setGeminiLoading(true);

    try {
      const recommendations = await getAccommodationRecommendations(city);
      setGeminiModalContent(recommendations);
    } catch (error) {
      console.error("Error fetching accommodation recommendations:", error);
      // Show the actual error message to help debug
      setGeminiModalContent(
        `Sorry, we couldn't fetch accommodation recommendations at this time.\n\nError: ${error.message}\n\nPlease check the console for more details.`
      );
    } finally {
      setGeminiLoading(false);
    }
  };

  useEffect(() => {
    async function fetchWeather() {
      const city = meetingResults.event_location;
      const eventDate = new Date(meetingResults.event_dates.start);

      const coords = await getLatLonFromCity(city);
      if (!coords) return;

      const weatherData = await getWeatherForDate(
        coords.lat,
        coords.lon,
        eventDate
      );
      setWeather(weatherData);
    }
    fetchWeather();
  }, [meetingResults]);

  useEffect(() => {
    async function calculateJetLag() {
      const destination = meetingResults.event_location;
      const attendees = meetingResults.meeting_data?.attendees || {};

      // Get destination timezone
      const destTimezone = await getTimezoneFromCity(destination);
      if (!destTimezone) {
        setJetLagData(null);
        return;
      }

      // Calculate jet lag for each attendee city
      const jetLagResults = {};

      for (const [attendeeCity, count] of Object.entries(attendees)) {
        if (attendeeCity === destination) {
          // Same city - no jet lag
          jetLagResults[attendeeCity] = {
            timeDiff: 0,
            severity: {
              severity: "None",
              emoji: "✅",
              description: "Same timezone",
            },
            bufferDays: 0,
            homeTimezone: destTimezone,
            destTimezone: destTimezone,
          };
          continue;
        }

        const homeTimezone = await getTimezoneFromCity(attendeeCity);
        if (!homeTimezone) continue;

        const timeDiff = calculateTimeDifference(homeTimezone, destTimezone);
        const severity = getJetLagSeverity(timeDiff);
        const bufferDays = suggestArrivalBufferDays(timeDiff);

        jetLagResults[attendeeCity] = {
          timeDiff,
          severity,
          bufferDays,
          homeTimezone,
          destTimezone,
        };
      }

      setJetLagData(jetLagResults);
    }

    calculateJetLag();
  }, [meetingResults]);

  return createPortal(
    <div className="fixed inset-0 bg-[var(--bg)] z-[10000] w-screen h-screen overflow-auto">
      {/* Header Bar */}
      <div className="sticky top-0 bg-[var(--panel)] border-b border-[var(--border)] px-6 py-5 flex justify-between items-center z-[100] shadow-sm">
        <h2 className="m-0 text-[var(--text)] text-xl font-semibold">
          Location Details
        </h2>
        <button
          onClick={onClose}
          className="border border-[var(--border)] bg-transparent text-[var(--text)] rounded px-4 py-2 cursor-pointer text-sm font-medium transition-colors hover:bg-[var(--card)]"
        >
          Close
        </button>
      </div>

      {/* Content Container */}
      <div className="px-6 py-8 max-w-[1200px] mx-auto">
        {/* Hero Section */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-6 mb-6">
          <h3 className="m-0 mb-3 text-[var(--accent)] text-2xl font-semibold">
            {meetingResults.event_location}
          </h3>
          <div className="flex flex-col gap-2">
            <p className="m-0 text-[var(--muted)] text-sm">
              Optimal meeting location
            </p>
            <div className="mt-2 pt-3 border-t border-[var(--border)]">
              <div className="flex flex-col gap-1.5 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-[var(--muted)] font-medium">
                    Start:
                  </span>
                  <span className="text-[var(--text)]">
                    {new Date(meetingResults.event_dates.start).toLocaleString(
                      "en-US",
                      {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      }
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[var(--muted)] font-medium">End:</span>
                  <span className="text-[var(--text)]">
                    {new Date(meetingResults.event_dates.end).toLocaleString(
                      "en-US",
                      {
                        weekday: "long",
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                        hour12: true,
                      }
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-[repeat(auto-fit,minmax(250px,1fr))] gap-4 mb-6">
          {/* CO2 Emissions Card */}
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
            <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-3 font-medium">
              Emissions
            </h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-amber-400 mb-1">
                {meetingResults.total_co2}
              </div>
              <div className="text-xs text-[var(--muted)]">kg CO₂</div>
            </div>
          </div>

          {/* Average Travel Time Card */}
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
            <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-3 font-medium">
              Mean Travel
            </h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-[var(--accent)] mb-1">
                {meetingResults.average_travel_hours}
              </div>
              <div className="text-xs text-[var(--muted)]">hours</div>
            </div>
          </div>

          {/* Median Travel Time Card */}
          <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
            <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-3 font-medium">
              Median Travel
            </h4>
            <div className="text-center">
              <div className="text-2xl font-bold text-cyan-400 mb-1">
                {meetingResults.median_travel_hours}
              </div>
              <div className="text-xs text-[var(--muted)]">hours</div>
            </div>
          </div>

          {/* Weather Card */}
          {weather && (
            <div className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4">
              <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-3 font-medium">
                Weather
              </h4>
              <div className="text-center">
                {weather.type === "forecast" ? (
                  <div>
                    <div className="text-2xl font-bold text-cyan-400 mb-1">
                      {Math.round(weather.min)}° - {Math.round(weather.max)}°
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {(typeof weather.precipitation === "number"
                        ? weather.precipitation.toFixed(1)
                        : weather.precipitation) || "0"}
                      mm forecast
                    </div>
                  </div>
                ) : (
                  <div>
                    <div className="text-2xl font-bold text-cyan-400 mb-1">
                      ~{Math.round(weather.avgTemp)}°C
                    </div>
                    <div className="text-xs text-[var(--muted)]">
                      {(typeof weather.precipitation === "number"
                        ? weather.precipitation.toFixed(1)
                        : weather.precipitation) || "N/A"}
                      mm avg rainfall
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Gemini Recommendations Section */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-5 mb-6">
          <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-4 font-medium">
            AI Recommendations
          </h4>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
            <button
              onClick={handleGenerateItinerary}
              className="px-4 py-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg text-sm font-medium text-[var(--text)] transition-all hover:bg-[var(--accent)]/10 hover:border-[var(--accent)] hover:shadow-md active:scale-[0.98]"
            >
              Generate Itinerary
            </button>
            <button
              onClick={handleFindRestaurants}
              className="px-4 py-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg text-sm font-medium text-[var(--text)] transition-all hover:bg-[var(--accent)]/10 hover:border-[var(--accent)] hover:shadow-md active:scale-[0.98]"
            >
              Find Restaurants
            </button>
            <button
              onClick={handleFindActivities}
              className="px-4 py-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg text-sm font-medium text-[var(--text)] transition-all hover:bg-[var(--accent)]/10 hover:border-[var(--accent)] hover:shadow-md active:scale-[0.98]"
            >
              Find Activities
            </button>
            <button
              onClick={handleFindAccommodations}
              className="px-4 py-3 bg-[var(--panel)] border border-[var(--border)] rounded-lg text-sm font-medium text-[var(--text)] transition-all hover:bg-[var(--accent)]/10 hover:border-[var(--accent)] hover:shadow-md active:scale-[0.98]"
            >
              Find Accommodations
            </button>
          </div>
        </div>

        {/* Detailed Statistics */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-5 mb-6">
          <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-4 font-medium">
            Travel Statistics
          </h4>
          <div className="grid grid-cols-3 gap-3">
            <div className="text-center p-3 bg-[var(--panel)] rounded">
              <div className="text-xl font-bold text-[var(--accent)] mb-1">
                {meetingResults.median_travel_hours}
              </div>
              <div className="text-xs text-[var(--muted)] uppercase">
                Median
              </div>
            </div>
            <div className="text-center p-3 bg-[var(--panel)] rounded">
              <div className="text-xl font-bold text-emerald-400 mb-1">
                {meetingResults.min_travel_hours}
              </div>
              <div className="text-xs text-[var(--muted)] uppercase">
                Minimum
              </div>
            </div>
            <div className="text-center p-3 bg-[var(--panel)] rounded">
              <div className="text-xl font-bold text-amber-400 mb-1">
                {meetingResults.max_travel_hours}
              </div>
              <div className="text-xs text-[var(--muted)] uppercase">
                Maximum
              </div>
            </div>
          </div>
        </div>

        {/* Per-City Travel Hours */}
        <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-5 mb-6">
          <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-4 font-medium">
            By Location
          </h4>
          <div className="flex flex-col gap-2">
            {Object.entries(meetingResults.attendee_travel_hours).map(
              ([city, hours]) => (
                <div
                  key={city}
                  className="flex justify-between items-center px-4 py-2.5 bg-[var(--panel)] rounded transition-colors hover:bg-[var(--accent)]/5"
                >
                  <span className="text-sm text-[var(--text)] font-medium">
                    {city}
                  </span>
                  <span className="text-sm text-[var(--accent)] font-semibold">
                    {hours}h
                  </span>
                </div>
              )
            )}
          </div>
        </div>

        {/* Jet Lag Impact Calculator */}
        {jetLagData && (
          <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg p-5">
            <h4 className="text-[var(--muted)] text-xs uppercase tracking-wide m-0 mb-4 font-medium">
              Jet Lag Impact Calculator
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {Object.entries(jetLagData).map(([city, data]) => {
                const attendeeCount =
                  meetingResults.meeting_data?.attendees?.[city] || 1;
                const timeDiffDisplay =
                  data.timeDiff === null
                    ? "?"
                    : data.timeDiff > 0
                    ? `+${data.timeDiff.toFixed(1)}h`
                    : `${data.timeDiff.toFixed(1)}h`;

                return (
                  <div
                    key={city}
                    className="bg-[var(--panel)] border border-[var(--border)] rounded-lg p-4"
                  >
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm font-semibold text-[var(--text)]">
                            {city}
                          </span>
                          <span className="text-xs text-[var(--muted)]">
                            ({attendeeCount} attendee
                            {attendeeCount > 1 ? "s" : ""})
                          </span>
                        </div>
                        <div className="flex items-center gap-2 mb-2">
                          <span className="text-sm text-[var(--text)] font-medium">
                            {city} → {meetingResults.event_location} =
                          </span>
                          <span className="text-lg">{data.severity.emoji}</span>
                          <span className="text-sm font-semibold text-[var(--text)]">
                            {data.severity.severity}
                          </span>
                          <span className="text-xs text-[var(--muted)]">
                            ({Math.abs(data.timeDiff || 0).toFixed(1)}h shift)
                          </span>
                        </div>
                        <div className="text-xs text-[var(--muted)] mb-2">
                          Time difference: {timeDiffDisplay}
                        </div>
                        {data.bufferDays > 0 && (
                          <div className="mt-2 pt-2 border-t border-[var(--border)]">
                            <div className="text-xs text-amber-400 font-medium">
                              💡 Suggested arrival buffer: {data.bufferDays} day
                              {data.bufferDays > 1 ? "s" : ""}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Gemini Modal */}
      <GeminiModal
        isOpen={geminiModalOpen}
        onClose={() => setGeminiModalOpen(false)}
        title={geminiModalTitle}
        content={geminiModalContent}
        isLoading={geminiLoading}
      />
    </div>,
    document.body
  );
};

export default ExpandedView;
