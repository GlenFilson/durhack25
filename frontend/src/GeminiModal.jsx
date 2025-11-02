import { createPortal } from "react-dom";

// Helper function to parse and format restaurant recommendations
function formatRestaurantContent(content) {
  const lines = content.split("\n");
  const elements = [];
  let currentRestaurant = { name: null, details: [] };
  let i = 0;

  // Helper to clean markdown formatting (remove asterisks and bold markers)
  const cleanMarkdown = (text) => {
    if (!text) return "";
    return text
      .replace(/^\*\s*/, "") // Remove leading asterisk and space
      .replace(/\*\*/g, "") // Remove bold markers
      .replace(/\*/g, "") // Remove any remaining asterisks
      .trim();
  };

  // Field labels we recognize (for restaurants and accommodations)
  const fieldLabels = [
    // Restaurant fields
    "Cuisine Type",
    "Cuisine",
    "Price Range",
    "Rating/Reputation",
    "Rating",
    "Description",
    "Why it stands out",
    // Accommodation fields
    "Star rating",
    "Star Rating",
    "Quality level",
    "Quality Level",
    "Key amenities",
    "Key Amenities",
    "Amenities",
    "One short reason",
    "One short reason why it's recommended",
    "Why it's recommended",
    // Activity fields
    "Type",
    "Short description",
    "Description",
    "Local tips",
    "Local Tip",
    "Local tip",
    "Best time to visit",
    "Best Time to Visit",
    "Tips",
    // Itinerary fields
    "Morning",
    "Afternoon",
    "Evening",
  ];

  // Check if a line is a field label (after cleaning markdown)
  const isFieldLabel = (line) => {
    const cleaned = cleanMarkdown(line);
    return fieldLabels.some((label) => cleaned.startsWith(label + ":"));
  };

  // Check if a line is a day heading (for itinerary)
  const isDayHeading = (line) => {
    const cleaned = cleanMarkdown(line);
    // Check for "Day X – Title:" format
    return cleaned.match(/^Day \d+[–-]/) !== null;
  };

  // Check if a line is likely a restaurant/activity/accommodation name (after cleaning markdown)
  const isRestaurantName = (line, nextLine) => {
    const cleaned = cleanMarkdown(line);
    if (!cleaned || cleaned.length < 2) return false;

    // Check for day headings (itinerary format)
    if (isDayHeading(line)) {
      return true;
    }

    // Check for numbered activity names (e.g., "1. Activity Name:")
    const numberedMatch = cleaned.match(/^\d+\.\s*(.+)$/);
    if (numberedMatch) {
      // This is a numbered name - check if it ends with colon (activity/accommodation name)
      if (cleaned.endsWith(":")) {
        return true;
      }
      // Or if next line is a field label or description starts
      if (nextLine && (isFieldLabel(nextLine) || !nextLine.match(/^\d+\./))) {
        return true;
      }
    }

    // If it has a colon but is not a field label and not too long, it might be a name
    if (cleaned.includes(":")) {
      // Check if it's actually a field label
      if (isFieldLabel(line)) return false;
      // If it ends with colon and is reasonably short, it's likely a name
      if (cleaned.endsWith(":") && cleaned.length < 150) {
        return true;
      }
      return false;
    }

    // If next line is a field label, this is likely a restaurant/activity/accommodation name
    if (nextLine && isFieldLabel(nextLine)) return true;

    // If line doesn't have common field label patterns and is reasonably short
    if (
      cleaned.length < 100 &&
      !cleaned.includes(",") &&
      !cleaned.includes(".")
    ) {
      return true;
    }
    return false;
  };

  // Helper to extract clean name from a line (remove numbering)
  const extractCleanName = (line) => {
    const cleaned = cleanMarkdown(line);
    // Remove numbering like "1. " or "1."
    const numberedMatch = cleaned.match(/^\d+\.\s*(.+)$/);
    if (numberedMatch) {
      // Remove trailing colon if present
      return numberedMatch[1].replace(/:\s*$/, "").trim();
    }
    // Remove trailing colon if present
    return cleaned.replace(/:\s*$/, "").trim();
  };

  // Process intro text
  while (i < lines.length) {
    const line = lines[i].trim();
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : null;

    if (!line) {
      i++;
      continue;
    }

    // Check if we've found the first restaurant
    if (isRestaurantName(line, nextLine)) {
      break;
    }

    // Add intro text (clean markdown)
    const cleanedIntro = cleanMarkdown(line);
    if (cleanedIntro) {
      elements.push(
        <p
          key={`intro-${i}`}
          className="mb-5 text-[var(--text)] text-base leading-relaxed"
        >
          {cleanedIntro}
        </p>
      );
    }
    i++;
  }

  // Process restaurants
  while (i < lines.length) {
    const line = lines[i].trim();
    const nextLine = i + 1 < lines.length ? lines[i + 1].trim() : null;

    // Skip empty lines
    if (!line) {
      i++;
      continue;
    }

    // Check if this is a restaurant name
    if (isRestaurantName(line, nextLine)) {
      // Save previous restaurant if exists
      if (currentRestaurant.name) {
        elements.push(
          <div
            key={`restaurant-${i}`}
            className="mb-8 pb-6 border-b border-[var(--border)]"
          >
            <h3 className="text-[var(--accent)] font-bold text-xl mb-4">
              {currentRestaurant.name}
            </h3>
            <div className="space-y-2.5">{currentRestaurant.details}</div>
          </div>
        );
      }

      // Start new restaurant (extract clean name, removing numbering if present)
      const restaurantName = extractCleanName(line);
      currentRestaurant = { name: restaurantName, details: [] };
      i++;
      continue;
    }

    // Process restaurant/activity/accommodation details
    if (currentRestaurant.name) {
      // Check if this is the start of the next numbered item (for activities)
      const cleanedLine = cleanMarkdown(line);
      const nextNumberedMatch = cleanedLine.match(/^\d+\.\s*/);
      if (nextNumberedMatch && isRestaurantName(line, nextLine)) {
        // This is the start of the next item, break to start new one
        // (the outer loop will handle creating the new item)
        break;
      }

      // Check for field labels (after cleaning markdown)
      if (isFieldLabel(line)) {
        // Extract field name and value from cleaned line
        const colonIndex = cleanedLine.indexOf(":");
        const fieldName = cleanedLine.substring(0, colonIndex).trim();
        const fieldValue = cleanedLine.substring(colonIndex + 1).trim();

        currentRestaurant.details.push(
          <div key={`field-${i}`} className="mb-2.5">
            <span className="text-[var(--muted)] text-sm uppercase tracking-wide font-medium mr-3">
              {fieldName}:
            </span>
            <span className="text-[var(--text)] text-base">{fieldValue}</span>
          </div>
        );
      } else if (cleanedLine && !cleanedLine.match(/^\d+\./)) {
        // Regular description text (already cleaned, but not a numbered item)
        currentRestaurant.details.push(
          <div
            key={`desc-${i}`}
            className="mt-1 mb-2.5 text-[var(--text)] text-base leading-relaxed"
          >
            {cleanedLine}
          </div>
        );
      }
    }

    i++;
  }

  // Add last restaurant if exists (ensure it has a separator too)
  if (currentRestaurant.name) {
    elements.push(
      <div
        key={`restaurant-final`}
        className="mb-8 pb-6 border-b border-[var(--border)]"
      >
        <h3 className="text-[var(--accent)] font-bold text-xl mb-4">
          {currentRestaurant.name}
        </h3>
        <div className="space-y-2.5">{currentRestaurant.details}</div>
      </div>
    );
  }

  return elements.length > 0 ? (
    elements
  ) : (
    <div className="text-[var(--text)] whitespace-pre-wrap">{content}</div>
  );
}

const GeminiModal = ({ isOpen, onClose, title, content, isLoading }) => {
  if (!isOpen) return null;

  return createPortal(
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[20000] flex items-center justify-center p-4">
      <div className="bg-[var(--card)] border border-[var(--border)] rounded-lg shadow-2xl w-full max-w-2xl max-h-[80vh] flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border)] flex justify-between items-center">
          <h3 className="text-[var(--text)] text-lg font-semibold m-0">
            {title}
          </h3>
          <button
            onClick={onClose}
            className="text-[var(--muted)] hover:text-[var(--text)] transition-colors text-xl font-bold leading-none w-6 h-6 flex items-center justify-center rounded hover:bg-[var(--panel)]"
            aria-label="Close"
          >
            ×
          </button>
        </div>

        {/* Content Area - Chat Style */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-[var(--accent)] border-t-transparent rounded-full animate-spin"></div>
                <p className="text-[var(--muted)] text-sm">
                  Getting recommendations...
                </p>
              </div>
            </div>
          ) : content ? (
            <div className="space-y-4">
              {/* AI Message Bubble */}
              <div className="flex gap-3">
                <div className="w-8 h-8 rounded-full bg-[var(--accent)] flex items-center justify-center flex-shrink-0">
                  <span className="text-white text-xs font-bold">AI</span>
                </div>
                <div className="flex-1">
                  <div className="bg-[var(--panel)] rounded-lg p-4 border border-[var(--border)]">
                    <div className="text-[var(--text)] text-sm">
                      {formatRestaurantContent(content)}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="text-center py-8 text-[var(--muted)]">
              No content available
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border)]">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-[var(--panel)] border border-[var(--border)] rounded-lg text-[var(--text)] text-sm font-medium transition-colors hover:bg-[var(--accent)]/10 hover:border-[var(--accent)]"
          >
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default GeminiModal;
