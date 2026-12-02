/* =========================================================
   ECOGUIDE - ECOQUEST AI CHATBOT INTERFACE
========================================================= */

(function () {

    // Prevent duplicate chatbot initialization
    if (document.getElementById("ecoGuideWidget")) return;

    // =========================
    // CSS
    // =========================

    const ecoGuideCSS = `
        #ecoGuideWidget {
            position: fixed;
            bottom: 25px;
            right: 25px;
            z-index: 99999;
            font-family: inherit;
        }

        #ecoGuideButton {
            width: 65px;
            height: 65px;
            border-radius: 50%;
            border: none;
            cursor: pointer;
            font-size: 28px;
            background: linear-gradient(135deg, #35e078, #13a84f);
            color: #062011;
            box-shadow: 0 8px 30px rgba(36, 220, 105, 0.35);
            transition: 0.3s;
        }

        #ecoGuideButton:hover {
            transform: scale(1.08);
        }

        #ecoGuidePanel {
            position: absolute;
            bottom: 82px;
            right: 0;
            width: 370px;
            height: 520px;
            max-height: calc(100vh - 120px);
            background: #07170e;
            border: 1px solid rgba(76, 220, 120, 0.25);
            border-radius: 20px;
            overflow: hidden;
            display: none;
            flex-direction: column;
            box-shadow: 0 15px 50px rgba(0, 0, 0, 0.45);
        }

        #ecoGuidePanel.open {
            display: flex;
            animation: ecoGuideOpen 0.25s ease;
        }

        @keyframes ecoGuideOpen {
            from {
                opacity: 0;
                transform: translateY(15px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        /* HEADER */

        .eco-guide-header {
            padding: 18px;
            background: linear-gradient(135deg, #123d22, #0b2917);
            display: flex;
            align-items: center;
            justify-content: space-between;
            border-bottom: 1px solid rgba(76, 220, 120, 0.15);
        }

        .eco-guide-brand {
            display: flex;
            align-items: center;
            gap: 12px;
        }

        .eco-guide-avatar {
            width: 42px;
            height: 42px;
            background: #28c963;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 22px;
        }

        .eco-guide-title {
            color: #ffffff;
            font-size: 16px;
            font-weight: 700;
        }

        .eco-guide-status {
            color: #80e8a1;
            font-size: 12px;
            margin-top: 3px;
        }

        #ecoGuideClose {
            border: none;
            background: transparent;
            color: #b7d6c0;
            font-size: 24px;
            cursor: pointer;
        }

        /* CHAT AREA */

        #ecoGuideMessages {
            flex: 1;
            padding: 16px;
            overflow-y: auto;
            display: flex;
            flex-direction: column;
            gap: 14px;
        }

        .eco-guide-message {
            max-width: 85%;
            padding: 12px 14px;
            border-radius: 14px;
            font-size: 13px;
            line-height: 1.65;
            white-space: pre-wrap;
            word-wrap: break-word;
        }

        .eco-guide-bot {
            align-self: flex-start;
            background: #10291a;
            color: #d8f0df;
            border: 1px solid rgba(76, 220, 120, 0.12);
            border-bottom-left-radius: 4px;
        }

        .eco-guide-user {
            align-self: flex-end;
            background: #21bd5b;
            color: #052111;
            border-bottom-right-radius: 4px;
            font-weight: 500;
        }

        /* SUGGESTIONS */

        .eco-guide-suggestions {
            padding: 0 14px 12px;
            display: flex;
            flex-wrap: wrap;
            gap: 7px;
        }

        .eco-guide-suggestion {
            border: 1px solid rgba(68, 210, 115, 0.3);
            background: #0d2415;
            color: #8ce5a8;
            padding: 8px 10px;
            border-radius: 20px;
            font-size: 11px;
            cursor: pointer;
        }

        .eco-guide-suggestion:hover {
            background: #164426;
        }

        /* INPUT */

        .eco-guide-input-area {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px;
            background: #091d11;
            border-top: 1px solid rgba(76, 220, 120, 0.15);
        }

        #ecoGuideInput {
            flex: 1;
            min-width: 0;
            padding: 12px;
            border-radius: 12px;
            border: 1px solid #20452d;
            outline: none;
            background: #102519;
            color: white;
            font-size: 13px;
        }

        #ecoGuideInput:focus {
            border-color: #34d36f;
        }

        #ecoGuideSend {
            width: 42px;
            height: 42px;
            border: none;
            border-radius: 12px;
            cursor: pointer;
            background: #25c461;
            color: #052111;
            font-size: 18px;
        }

        #ecoGuideSend:hover {
            background: #43e17d;
        }

        /* MOBILE */

        @media (max-width: 480px) {

            #ecoGuideWidget {
                right: 15px;
                bottom: 15px;
            }

            #ecoGuideButton {
                width: 58px;
                height: 58px;
            }

            #ecoGuidePanel {
                position: fixed;
                right: 10px;
                left: 10px;
                bottom: 85px;
                width: auto;
                height: min(600px, calc(100vh - 110px));
                max-height: none;
                border-radius: 18px;
            }
        }
    `;

    const style = document.createElement("style");
    style.textContent = ecoGuideCSS;
    document.head.appendChild(style);


    // =========================
    // CHATBOT HTML
    // =========================

    const widget = document.createElement("div");
    widget.id = "ecoGuideWidget";

    widget.innerHTML = `
        <div id="ecoGuidePanel">

            <div class="eco-guide-header">

                <div class="eco-guide-brand">
                    <div class="eco-guide-avatar">🌱</div>

                    <div>
                        <div class="eco-guide-title">EcoGuide</div>
                        <div class="eco-guide-status">
                            ● Your EcoQuest Assistant
                        </div>
                    </div>
                </div>

                <button id="ecoGuideClose" aria-label="Close chatbot">
                    ×
                </button>

            </div>

            <div id="ecoGuideMessages"></div>

            <div class="eco-guide-suggestions">

                <button class="eco-guide-suggestion">
                    🌍 Reduce pollution
                </button>

                <button class="eco-guide-suggestion">
                    💧 Save water
                </button>

                <button class="eco-guide-suggestion">
                    🌱 Mission ideas
                </button>

            </div>

            <div class="eco-guide-input-area">

                <input
                    type="text"
                    id="ecoGuideInput"
                    placeholder="Ask EcoGuide anything..."
                    autocomplete="off"
                >

                <button id="ecoGuideSend" aria-label="Send message">
                    ➤
                </button>

            </div>

        </div>

        <button id="ecoGuideButton" aria-label="Open EcoGuide">
            🌱
        </button>
    `;

    document.body.appendChild(widget);


    // =========================
    // ELEMENTS
    // =========================

    const panel = document.getElementById("ecoGuidePanel");
    const openButton = document.getElementById("ecoGuideButton");
    const closeButton = document.getElementById("ecoGuideClose");
    const messages = document.getElementById("ecoGuideMessages");
    const input = document.getElementById("ecoGuideInput");
    const sendButton = document.getElementById("ecoGuideSend");

// =========================
// CONVERSATION MEMORY
// =========================

let ecoGuideHistory = JSON.parse(
    localStorage.getItem("ecoGuideHistory") || "[]"
);
    // =========================
    // OPEN / CLOSE
    // =========================

    openButton.addEventListener("click", function () {
        panel.classList.toggle("open");

        if (panel.classList.contains("open")) {
            input.focus();
        }
    });

    closeButton.addEventListener("click", function () {
        panel.classList.remove("open");
    });


    // =========================
    // MESSAGE DISPLAY
    // =========================

    function addMessage(text, type) {

        const message = document.createElement("div");

        message.className =
            "eco-guide-message " +
            (type === "user"
                ? "eco-guide-user"
                : "eco-guide-bot");

        message.textContent = text;

        messages.appendChild(message);

        messages.scrollTop = messages.scrollHeight;
    }


    // =========================
    // TEMPORARY DEMO RESPONSES
    // =========================

    function getEcoResponse(question) {

        const q = question.toLowerCase();

        if (
            q.includes("water") ||
            q.includes("save water")
        ) {
            return `💧 Here are some simple ways to save water:

• Turn off taps while brushing.
• Use a bucket instead of a shower.
• Fix leaking taps.
• Reuse water for plants where possible.
• Avoid unnecessary water usage.

🌱 EcoQuest Challenge: Try saving at least 5 litres of water today!`;
        }

        if (
            q.includes("plastic") ||
            q.includes("pollution")
        ) {
            return `🌍 You can reduce plastic pollution by:

• Carrying a reusable water bottle.
• Using cloth bags.
• Avoiding single-use plastic.
• Segregating recyclable waste.
• Participating in campus clean-up drives.

🌱 Small actions by many people create a big impact!`;
        }

        if (
            q.includes("tree") ||
            q.includes("plant")
        ) {
            return `🌳 Planting trees helps our environment by:

• Absorbing carbon dioxide.
• Producing oxygen.
• Supporting birds and wildlife.
• Reducing soil erosion.
• Cooling the surrounding environment.

Remember: Planting a tree is only the beginning. Regular watering and care are equally important!`;
        }

        if (
            q.includes("mission") ||
            q.includes("activity") ||
            q.includes("idea")
        ) {
            return `🌱 Here are some EcoQuest mission ideas:

1. Carry a reusable bottle for one day.
2. Segregate waste at home.
3. Plant and care for a sapling.
4. Clean a small area around your campus.
5. Switch off unnecessary lights.
6. Collect recyclable materials.

📸 Remember to capture evidence if your EcoQuest mission requires verification!`;
        }

        if (
            q.includes("carbon") ||
            q.includes("footprint")
        ) {
            return `🌍 A carbon footprint is the total amount of greenhouse gases produced by our activities.

Examples include:
• Using cars and bikes.
• Electricity consumption.
• Buying products.
• Food production.
• Waste generation.

You can reduce your carbon footprint by walking, cycling, saving electricity, reducing waste and using reusable products.`;
        }

        if (
            q.includes("hello") ||
            q.includes("hi") ||
            q.includes("hey")
        ) {
            return `Hey there! 👋🌱

I'm EcoGuide, your environmental assistant.

You can ask me about:
🌍 Sustainability
💧 Water conservation
♻️ Waste management
🌳 Tree planting
🎯 EcoQuest missions

What would you like to learn today?`;
        }

        return `🌱 That's an interesting question!

As your EcoGuide assistant, I can help you learn about environmental sustainability, conservation, recycling, pollution prevention and EcoQuest missions.

Try asking me:

• How can I save water?
• How do I reduce plastic pollution?
• Give me environmental mission ideas.
• What is a carbon footprint?

Let's make every action count! 🌍`;
    }


    // =========================
    // SEND MESSAGE
    // =========================

   // =========================
// SEND MESSAGE TO REAL AI
// =========================

async function sendMessage() {

    const question = input.value.trim();

    if (!question) return;

    // Display user's message
    addMessage(question, "user");

    input.value = "";

    // Disable input while AI responds
    sendButton.disabled = true;
    input.disabled = true;

    sendButton.textContent = "…";

    // Typing indicator
    const typingMessage = document.createElement("div");

    typingMessage.className =
        "eco-guide-message eco-guide-bot";

    typingMessage.textContent = "🌱 EcoGuide is thinking...";

    messages.appendChild(typingMessage);

    messages.scrollTop = messages.scrollHeight;

    try {

        const response = await fetch(
            "http://localhost:5000/api/ecoguide/chat",
            {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
    message: question,
    history: ecoGuideHistory.slice(-10)
})
            }
        );

        const data = await response.json();

        // Remove typing indicator
        typingMessage.remove();

        if (!response.ok || !data.success) {

            addMessage(
                data.message ||
                "Sorry, I couldn't answer that. Please try again.",
                "bot"
            );

 } else {

    // Display AI response
    addMessage(data.reply, "bot");

    // Save conversation history
    ecoGuideHistory.push(
        {
            role: "user",
            content: question
        },
        {
            role: "assistant",
            content: data.reply
        }
    );

    ecoGuideHistory = ecoGuideHistory.slice(-20);

    localStorage.setItem(
        "ecoGuideHistory",
        JSON.stringify(ecoGuideHistory)
    );

    // Add Save Mission button if this is a mission suggestion
    if (
        question.toLowerCase().includes("mission") ||
        question.toLowerCase().includes("activity") ||
        data.reply.toLowerCase().includes("mission title")
    ) {

        addSaveMissionButton(data.reply);

    }

}

    } catch (error) {

        console.error("EcoGuide connection error:", error);

        typingMessage.remove();

        addMessage(
            "⚠️ I couldn't connect to EcoGuide. Please check whether your backend server is running.",
            "bot"
        );

    } finally {

        sendButton.disabled = false;
        input.disabled = false;

        sendButton.textContent = "➤";

        input.focus();

    }
}

    sendButton.addEventListener("click", sendMessage);

    input.addEventListener("keydown", function (event) {

        if (event.key === "Enter") {
            sendMessage();
        }

    });


    // =========================
    // SUGGESTION BUTTONS
    // =========================

    document
        .querySelectorAll(".eco-guide-suggestion")
        .forEach(function (button) {

            button.addEventListener("click", function () {

                input.value = button.textContent
                    .replace(/[🌍💧🌱]/g, "")
                    .trim();

                sendMessage();

            });

        });


    // =========================
    // INITIAL MESSAGE
    // =========================
// Initial welcome message
// Initial welcome message
addMessage(
    `Hey ${localStorage.getItem("ecoquestUserName") || "Eco Explorer"}! 🌱

Welcome to EcoGuide!

I'm here to help you with environmental questions, sustainability tips and EcoQuest missions.

How can I help you today? 🌍`,
    "bot"
);

// ========================================
// SAVE AI MISSION BUTTON
// ========================================

function addSaveMissionButton(aiResponse) {

    const button = document.createElement("button");

    button.textContent = "🌱 Save Mission to EcoQuest";

    button.className = "eco-guide-save-mission";

    button.style.cssText = `
        display: block;
        margin: 12px 0 15px 10px;
        padding: 12px 18px;
        border: none;
        border-radius: 12px;
        background: linear-gradient(135deg, #22c55e, #16a34a);
        color: #052e16;
        font-weight: 700;
        cursor: pointer;
        font-size: 14px;
    `;

    button.addEventListener("click", async function () {

        button.disabled = true;
        button.textContent = "⏳ Saving mission...";

        // Extract title from first meaningful line
        const lines = aiResponse
            .split("\n")
            .map(line => line.trim())
            .filter(Boolean);

        let title = lines[0] || "AI Environmental Mission";

        title = title
            .replace(/[#*🌱🎯📝📸⏱️⭐🌍]/g, "")
            .replace(/^Mission Title:\s*/i, "")
            .trim();

        // Extract points
        const pointsMatch = aiResponse.match(
            /(?:suggested\s*)?points?\s*[:\-]?\s*(\d+)/i
        );

        const points = pointsMatch
            ? Number(pointsMatch[1])
            : 30;

        // Extract difficulty
        const difficultyMatch = aiResponse.match(
            /difficulty\s*[:\-]?\s*(easy|medium|hard)/i
        );

        const difficulty = difficultyMatch
            ? difficultyMatch[1].charAt(0).toUpperCase() +
              difficultyMatch[1].slice(1).toLowerCase()
            : "Easy";

        // Determine category
        const lowerResponse = aiResponse.toLowerCase();

        let category = "Environment";

        if (lowerResponse.includes("plastic") ||
            lowerResponse.includes("waste") ||
            lowerResponse.includes("recycl")) {
            category = "Waste";
        } else if (
            lowerResponse.includes("water")
        ) {
            category = "Water";
        } else if (
            lowerResponse.includes("tree") ||
            lowerResponse.includes("plant") ||
            lowerResponse.includes("green")
        ) {
            category = "Nature";
        } else if (
            lowerResponse.includes("energy") ||
            lowerResponse.includes("electricity")
        ) {
            category = "Energy";
        } else if (
            lowerResponse.includes("transport") ||
            lowerResponse.includes("walk") ||
            lowerResponse.includes("cycle")
        ) {
            category = "Transport";
        }

        try {

            const response = await fetch(
                "http://localhost:5000/api/missions/ai-save",
                {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    body: JSON.stringify({
                        title: title.substring(0, 150),
                        description: aiResponse,
                        category: category,
                        points: Math.min(
                            Math.max(points, 10),
                            100
                        ),
                        difficulty: difficulty
                    })
                }
            );

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(
                    result.message || "Failed to save mission"
                );
            }

            button.textContent = "✅ Mission Saved! Awaiting Approval";
            button.style.background = "#14532d";
            button.style.color = "#bbf7d0";

        } catch (error) {

            console.error("Save mission error:", error);

            button.disabled = false;
            button.textContent = "❌ Failed — Try Again";

            alert(
                "Unable to save mission. Make sure the backend server is running."
            );

        }

    });

    messages.appendChild(button);

    messages.scrollTop = messages.scrollHeight;
}

})();