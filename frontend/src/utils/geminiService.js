import { GoogleGenerativeAI } from "@google/generative-ai";

// Get API key from environment variable
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Initialize the Gemini client
const genAI = new GoogleGenerativeAI(API_KEY);

/**
 * Calls the Gemini API with a given prompt
 * @param {string} prompt - The prompt to send to Gemini
 * @param {string} modelName - The model name to use (default: gemini-pro)
 * @returns {Promise<string>} - The generated text response
 */
export async function callGeminiAPI(prompt, modelName = "gemini-pro") {
  try {
    if (!API_KEY) {
      throw new Error(
        "Gemini API key is not set. Please check your .env file."
      );
    }

    // Get the model dynamically
    const model = genAI.getGenerativeModel({ model: modelName });

    const result = await model.generateContent(prompt);
    const response = result.response;
    const text = response.text();

    return text;
  } catch (error) {
    console.error(`Error calling Gemini API with model ${modelName}:`, error);

    // If we tried a newer model and it failed, try falling back to gemini-pro
    if (modelName !== "gemini-pro" && error.message.includes("not found")) {
      console.log("Falling back to gemini-pro model...");
      return await callGeminiAPI(prompt, "gemini-pro");
    }

    // Include the error message in the thrown error so it can be displayed
    throw new Error(error.message || "Failed to call Gemini API");
  }
}

/**
 * Gets restaurant recommendations for a city
 * @param {string} cityName - The name of the city
 * @returns {Promise<string>} - Formatted restaurant recommendations
 */
export async function getRestaurantRecommendations(cityName) {
  const prompt = `You are a local dining expert. Recommend 5 of the best restaurants in ${cityName}. 

For each restaurant, include:

- Name

- Cuisine type

- Price range (e.g. $, $$, $$$, $$$$)

- Approximate rating or reputation (if known)

- A short 1–2 sentence description of why it stands out (e.g., Michelin star, local favorite, great views, famous dish)

Include a mix of options: one fine-dining or Michelin restaurant, one trendy spot, one local favorite, and one casual option. 

Format the results as a neat, readable list with bullet points or sections.`;

  // Try gemini-2.0-flash first, fallback to gemini-pro if not available
  try {
    return await callGeminiAPI(prompt, "gemini-2.0-flash");
  } catch (error) {
    console.log("Trying fallback to gemini-pro...");
    return await callGeminiAPI(prompt, "gemini-pro");
  }
}

/**
 * Gets accommodation recommendations for a city
 * @param {string} cityName - The name of the city
 * @returns {Promise<string>} - Formatted accommodation recommendations
 */
export async function getAccommodationRecommendations(cityName) {
  const prompt = `You are a travel assistant helping users book accommodations in ${cityName}. 

List 5 highly rated hotels suitable for business travelers and meeting attendees. 

Include:

- Hotel name

- Star rating or quality level

- Price range (budget, mid-range, luxury)

- Key amenities (Wi-Fi, meeting rooms, airport proximity, breakfast)

- One short reason why it's recommended

Include a balanced variety: 2 luxury, 2 mid-range, 1 budget. 

Keep descriptions brief and professional.`;

  // Try gemini-2.0-flash first, fallback to gemini-pro if not available
  try {
    return await callGeminiAPI(prompt, "gemini-2.0-flash");
  } catch (error) {
    console.log("Trying fallback to gemini-pro...");
    return await callGeminiAPI(prompt, "gemini-pro");
  }
}

/**
 * Gets activity recommendations for a city
 * @param {string} cityName - The name of the city
 * @returns {Promise<string>} - Formatted activity recommendations
 */
export async function getActivityRecommendations(cityName) {
  const prompt = `You are a city guide for visitors in ${cityName}. 

Recommend 5 interesting activities, landmarks, or experiences for people attending a meeting there. 

For EACH activity, format it EXACTLY as follows:

[Activity Name]:

Description: [1–2 sentences describing the activity]

Type: [e.g., cultural, nature, dining, nightlife, shopping]

Local Tip: [any local tips or best time to visit]

IMPORTANT FORMATTING RULES:
- Start each activity with just the activity name on its own line, followed by a colon (no "Activity Name:" label)
- Include "Description:" as a label followed by the description text
- Include "Type:" as a label followed by the type
- Include "Local Tip:" as a label followed by the tip
- Separate each activity with a blank line
- Do not use numbered lists (1., 2., etc.)
- Do not use asterisks or markdown formatting
- Keep the format consistent for all 5 activities

Example format:
Dharavi Slum Tour:

Description: Explore the vibrant and industrious heart of Dharavi, one of Asia's largest slums.

Type: Cultural, Social

Local Tip: Book a tour with a reputable company that ensures fair compensation for residents.

Focus on unique and memorable experiences — not just tourist traps — that could be done after meetings or during free time.`;

  // Try gemini-2.0-flash first, fallback to gemini-pro if not available
  try {
    return await callGeminiAPI(prompt, "gemini-2.0-flash");
  } catch (error) {
    console.log("Trying fallback to gemini-pro...");
    return await callGeminiAPI(prompt, "gemini-pro");
  }
}

/**
 * Gets itinerary recommendations for a business meeting
 * @param {string} cityName - The name of the city
 * @param {string} startDate - Start date (ISO format)
 * @param {string} endDate - End date (ISO format)
 * @param {number} meetingDurationHours - Hours of meetings per day
 * @returns {Promise<string>} - Formatted itinerary recommendations
 */
export async function getItineraryRecommendations(
  cityName,
  startDate,
  endDate,
  meetingDurationHours
) {
  // Format dates for display
  const startDateObj = new Date(startDate);
  const endDateObj = new Date(endDate);
  const startDateStr = startDateObj.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const endDateStr = endDateObj.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  // Calculate number of days
  const timeDiff = endDateObj.getTime() - startDateObj.getTime();
  const daysDiff = Math.ceil(timeDiff / (1000 * 60 * 60 * 24)) + 1; // +1 to include both start and end days

  const prompt = `You are an AI travel planner for business meetings. 

Create a detailed itinerary for a corporate meeting in ${cityName} taking place from ${startDateStr} to ${endDateStr}.

THIS ITINERARY MUST BE EXACTLY ${daysDiff} DAYS LONG - NO MORE, NO LESS.

The meeting dates are: ${startDateStr} (Day 1) through ${endDateStr} (Day ${daysDiff}).
You must create EXACTLY ${daysDiff} days. If the meeting is ${daysDiff} days, create ${daysDiff} days. Do NOT create 5 days, 6 days, 7 days, or any other number. ONLY create ${daysDiff} days.

CRITICAL REQUIREMENTS:
- Day 1 = ${startDateStr}
- Day ${daysDiff} = ${endDateStr}
- Total days: ${daysDiff}
- STOP after Day ${daysDiff}. Do NOT add any more days.

The meeting should occupy roughly ${meetingDurationHours} hours per day, typically between 9:00 AM and 4:00 PM. 

After meetings, include suggestions for dinner and optional activities nearby (restaurants, entertainment, or sightseeing).

FORMAT THE ITINERARY EXACTLY AS FOLLOWS (${daysDiff} DAYS ONLY):

Day 1 – [Day Title for ${startDateStr}]:

Morning: [arrival/meeting details]
Afternoon: [meeting details or activities]
Evening: [dinner and optional activities]

${
  daysDiff >= 2
    ? `Day 2 – [Day Title]:

Morning: [details]
Afternoon: [details]
Evening: [details]`
    : ""
}

${
  daysDiff >= 3
    ? `Day 3 – [Day Title]:

Morning: [details]
Afternoon: [details]
Evening: [details]`
    : ""
}

${
  daysDiff >= 4
    ? `Day 4 – [Day Title]:

Morning: [details]
Afternoon: [details]
Evening: [details]`
    : ""
}

${
  daysDiff >= 5
    ? `Day 5 – [Day Title]:

Morning: [details]
Afternoon: [details]
Evening: [details]`
    : ""
}

[STOP HERE - This is exactly ${daysDiff} days. Do not add Day ${
    daysDiff + 1
  }, Day ${daysDiff + 2}, or any additional days.]

IMPORTANT FORMATTING RULES:
- You must create EXACTLY ${daysDiff} days. This is ${daysDiff} days total, starting from ${startDateStr} and ending on ${endDateStr}
- Day 1 corresponds to ${startDateStr}
- Day ${daysDiff} (the final day) corresponds to ${endDateStr}
- After Day ${daysDiff}, STOP. Do not create Day ${daysDiff + 1} or beyond
- Start each day with "Day [number] – [Day Title]:" followed by a colon
- Use "Morning:", "Afternoon:", and "Evening:" as section labels
- Include specific times for meetings (e.g., "9:00 AM - 12:00 PM: Team meetings")
- Include restaurant names and activity suggestions for evenings
- Keep descriptions clear and engaging
- Separate each day with a blank line
- Do not use numbered lists, asterisks, or markdown formatting
- Ensure the plan balances business efficiency with enjoyable local experiences

Example format for a ${daysDiff}-day itinerary:
Day 1 – Arrival & Welcome:

Morning: Arrival at Singapore Changi Airport, hotel check-in

Afternoon: Welcome lunch and initial team meeting (1:00 PM - 3:00 PM)

Evening: Dinner at The Bombay Canteen, followed by a walk around Marina Bay

${
  daysDiff >= 2
    ? `Day 2 – Core Meetings:

Morning: Strategy session (9:00 AM - 12:00 PM)

Afternoon: Breakout sessions and collaborative work (1:00 PM - 4:00 PM)

Evening: Dinner at Ziya, then optional visit to Gardens by the Bay`
    : ""
}

${
  daysDiff >= 3
    ? `Day ${daysDiff} – Departure:

Morning: Final wrap-up meeting (9:00 AM - 11:00 AM)

Afternoon: Check-out and airport transfer

Evening: Departure`
    : ""
}

Remember: This example shows ${daysDiff} days. Your itinerary must also be exactly ${daysDiff} days. Stop after Day ${daysDiff}.`;

  // Try gemini-2.0-flash first, fallback to gemini-pro if not available
  try {
    return await callGeminiAPI(prompt, "gemini-2.0-flash");
  } catch (error) {
    console.log("Trying fallback to gemini-pro...");
    return await callGeminiAPI(prompt, "gemini-pro");
  }
}
