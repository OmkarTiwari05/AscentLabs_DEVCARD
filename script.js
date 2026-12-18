
// ==========================================
// DEVCARD - GITHUB DEVELOPER DASHBOARD
// ==========================================


// 1. HTML ELEMENTS

const usernameInput = document.getElementById("username");
const searchBtn = document.getElementById("searchBtn");
const dashboard = document.getElementById("dashboard");

let languageChart = null;


// ==========================================
// 2. HELPER FUNCTION - HTML SECURITY
// ==========================================

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => {
        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        };

        return entities[character];
    });
}


// ==========================================
// 3. SEARCH BUTTON EVENT
// ==========================================

searchBtn.addEventListener("click", () => {

    const username = usernameInput.value.trim();

    if (username === "") {
        showError("Please enter a GitHub username.");
        return;
    }

    fetchGitHubUser(username);

});


// SEARCH USING ENTER KEY

usernameInput.addEventListener("keydown", event => {

    if (event.key === "Enter") {
        searchBtn.click();
    }

});


// ==========================================
// 4. LOADING SPINNER
// ==========================================

function showLoading() {

    dashboard.innerHTML = `
        <div class="loading-container">

            <div class="spinner"></div>

            <p>Fetching GitHub profile...</p>

        </div>
    `;

}


// ==========================================
// 5. ERROR CARD
// ==========================================

function showError(message) {

    dashboard.innerHTML = `
        <div class="error-card">

            <div class="error-icon">⚠️</div>

            <h3>Oops! Something went wrong</h3>

            <p>${escapeHTML(message)}</p>

        </div>
    `;

}


// ==========================================
// 6. FETCH GITHUB PROFILE
// ==========================================

async function fetchGitHubUser(username) {

    try {

        // Remove previous chart
        if (languageChart) {
            languageChart.destroy();
            languageChart = null;
        }

        // Show loading animation
        showLoading();

        searchBtn.disabled = true;

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}`
        );

        if (!response.ok) {

            if (response.status === 404) {
                throw new Error("GitHub user not found!");
            }

            if (response.status === 403) {
                throw new Error(
                    "API rate limit exceeded. Please try again later."
                );
            }

            throw new Error(
                "Something went wrong. Please try again."
            );

        }

        const userData = await response.json();

        // Display profile
        displayProfile(userData);

        // Fetch repositories
        await fetchGitHubRepos(username);

    } catch (error) {

        showError(error.message);

    } finally {

        searchBtn.disabled = false;

    }

}


// ==========================================
// 7. DISPLAY GITHUB PROFILE
// ==========================================

function displayProfile(user) {

    dashboard.innerHTML = `

        <div class="profile-card">

            <img
                src="${escapeHTML(user.avatar_url)}"
                alt="GitHub Profile Picture"
            >

            <div class="profile-info">

                <h2>
                    ${escapeHTML(user.name || user.login)}
                </h2>

                <p>
                    @${escapeHTML(user.login)}
                </p>

                <p>
                    ${escapeHTML(user.bio || "No bio available.")}
                </p>

                <div class="stats">

                    <div>
                        <strong>${user.public_repos}</strong>
                        <span>Repositories</span>
                    </div>

                    <div>
                        <strong>${user.followers}</strong>
                        <span>Followers</span>
                    </div>

                    <div>
                        <strong>${user.following}</strong>
                        <span>Following</span>
                    </div>

                </div>

                <a
                    href="${escapeHTML(user.html_url)}"
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    View GitHub Profile
                </a>

            </div>

        </div>

    `;

}


// ==========================================
// 8. FETCH GITHUB REPOSITORIES
// ==========================================

async function fetchGitHubRepos(username) {

    try {

        const response = await fetch(
            `https://api.github.com/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated`
        );

        if (!response.ok) {

            if (response.status === 403) {
                throw new Error(
                    "Repository API rate limit exceeded."
                );
            }

            throw new Error(
                "Unable to fetch repositories."
            );

        }

        const repos = await response.json();

        // Sort repositories by stars
        repos.sort((a, b) => {
            return b.stargazers_count - a.stargazers_count;
        });

        // Display top 5 repositories
        displayRepos(repos.slice(0, 5));

        // Display language chart
        displayLanguageChart(repos);

    } catch (error) {

        dashboard.innerHTML += `
            <div class="error-card">
                <div class="error-icon">⚠️</div>
                <h3>Repository Loading Failed</h3>
                <p>${escapeHTML(error.message)}</p>
            </div>
        `;

    }

}


// ==========================================
// 9. DISPLAY TOP REPOSITORIES
// ==========================================

function displayRepos(repos) {

    let repoHTML = `

        <section class="repositories">

            <h2>Top Repositories</h2>

            <div class="repo-list">

    `;

    if (repos.length === 0) {

        repoHTML += `
            <p>No public repositories found.</p>
        `;

    }

    repos.forEach(repo => {

        repoHTML += `

            <div class="repo-card">

                <h3>

                    <a
                        href="${escapeHTML(repo.html_url)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        ${escapeHTML(repo.name)}
                    </a>

                </h3>

                <p>
                    ${escapeHTML(
                        repo.description || "No description available."
                    )}
                </p>

                <div class="repo-details">

                    <span>
                        ⭐ ${repo.stargazers_count}
                    </span>

                    <span>
                        💻 ${escapeHTML(
                            repo.language || "Not specified"
                        )}
                    </span>

                </div>

            </div>

        `;

    });

    repoHTML += `

            </div>

        </section>

    `;

    dashboard.innerHTML += repoHTML;

}


// ==========================================
// 10. LANGUAGE ANALYTICS
// ==========================================

function displayLanguageChart(repos) {

    const languageCount = {};

    // Count repository primary languages
    repos.forEach(repo => {

        if (repo.language) {

            languageCount[repo.language] =
                (languageCount[repo.language] || 0) + 1;

        }

    });


    const languages = Object.keys(languageCount);
    const counts = Object.values(languageCount);


    // Create language section
    dashboard.innerHTML += `

        <section class="language-section">

            <h2>Language Analytics</h2>

            <p>Most used programming languages</p>

            <div class="chart-container">

                <canvas id="languageChart"></canvas>

            </div>

        </section>

    `;


    // Check language availability
    if (languages.length === 0) {

        document.querySelector(".language-section").innerHTML += `
            <p>No language data available.</p>
        `;

        return;

    }


    // Check Chart.js availability
    if (typeof Chart === "undefined") {

        document.querySelector(".language-section").innerHTML += `
            <p>Chart library could not be loaded.</p>
        `;

        return;

    }


    const ctx = document.getElementById("languageChart");


    // Create Doughnut Chart
    languageChart = new Chart(ctx, {

        type: "doughnut",

        data: {

            labels: languages,

            datasets: [{

                data: counts,

                backgroundColor: [
                    "#60a5fa",
                    "#a78bfa",
                    "#34d399",
                    "#fb923c",
                    "#f472b6",
                    "#facc15",
                    "#38bdf8",
                    "#f87171"
                ],

                borderWidth: 3,

                borderColor: "#111827",

                hoverOffset: 12

            }]

        },


        options: {

            responsive: true,

            maintainAspectRatio: true,

            cutout: "65%",

            plugins: {

                legend: {

                    position: "bottom",

                    labels: {

                        color: "#f1f5f9",

                        padding: 20,

                        usePointStyle: true,

                        pointStyle: "circle"

                    }

                },


                tooltip: {

                    callbacks: {

                        label: function(context) {

                            const total =
                                context.dataset.data.reduce(
                                    (sum, value) => sum + value,
                                    0
                                );

                            const percentage = (
                                context.raw / total * 100
                            ).toFixed(1);

                            return `${context.label}: ${percentage}%`;

                        }

                    }

                }

            }

        }

    });

}
