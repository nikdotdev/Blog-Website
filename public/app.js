const api = {
  register: "/api/auth/register",
  login: "/api/auth/login",
  posts: "/api/posts",
};

// Simple state
const state = {
  token: localStorage.getItem("token") || null,
  user: JSON.parse(localStorage.getItem("user") || "null"),
  page: 1,
  limit: 10,
  search: "",
  currentPostId: null,
};

// Helpers
const authHeaders = () => {
  if (!state.token) return {};
  return { Authorization: `Bearer ${state.token}` };
};

const el = (id) => document.getElementById(id);

// UI elements
const showLogin = () => {
  el("login-form").style.display = "block";
  el("register-form").style.display = "none";
};
const showRegister = () => {
  el("login-form").style.display = "none";
  el("register-form").style.display = "block";
};

function setAuthUI() {
  const logged = !!state.token;
  el("btn-logout").style.display = logged ? "inline-block" : "none";
  el("btn-show-login").style.display = logged ? "none" : "inline-block";
  el("btn-show-register").style.display = logged ? "none" : "inline-block";
  el("create-post").style.display = logged ? "block" : "none";
  el("add-comment").style.display = logged ? "block" : "none";
  // hide the whole auth section when logged in
  const authSection = el("auth-section");
  if (authSection) authSection.style.display = logged ? "none" : "block";
}

async function fetchJSON(url, options = {}) {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  if (!res.ok) throw { status: res.status, data };
  return data;
}

// Auth actions
el("btn-show-login").addEventListener("click", showLogin);
el("btn-show-register").addEventListener("click", showRegister);
el("btn-logout").addEventListener("click", () => {
  state.token = null;
  state.user = null;
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  setAuthUI();
  renderPosts();
});

el("btn-register").addEventListener("click", async () => {
  try {
    const username = el("reg-username").value.trim();
    const email = el("reg-email").value.trim();
    const password = el("reg-password").value;
    const res = await fetchJSON(api.register, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, email, password }),
    });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    // update UI and hide auth forms
    setAuthUI();
    el("login-form").style.display = "none";
    el("register-form").style.display = "none";
    el("reg-username").value = "";
    el("reg-email").value = "";
    el("reg-password").value = "";
    alert("Registered and logged in");
    // load posts for the logged-in user
    renderPosts();
  } catch (err) {
    alert(err.data?.message || "Register failed");
  }
});

el("btn-login").addEventListener("click", async () => {
  try {
    const email = el("login-email").value.trim();
    const password = el("login-password").value;
    const res = await fetchJSON(api.login, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    state.token = res.token;
    state.user = res.user;
    localStorage.setItem("token", res.token);
    localStorage.setItem("user", JSON.stringify(res.user));
    setAuthUI();
    el("login-email").value = "";
    el("login-password").value = "";
    alert("Logged in");
    renderPosts();
  } catch (err) {
    alert(err.data?.message || "Login failed");
  }
});

// Ensure auth forms hidden when logged in on load
if (state.token) {
  el("login-form").style.display = "none";
  el("register-form").style.display = "none";
}

// Posts
async function renderPosts() {
  try {
    // If not logged in, hide posts and prompt to login
    const list = el("posts-list");
    const pg = el("pagination");
    list.innerHTML = "";
    pg.innerHTML = "";
    if (!state.token) {
      list.innerHTML = '<p class="muted">Please login to view posts.</p>';
      return;
    }

    const q = `?page=${state.page}&limit=${state.limit}${
      state.search ? `&search=${encodeURIComponent(state.search)}` : ""
    }`;
    const res = await fetchJSON(`${api.posts}${q}`);
    res.posts.forEach((p) => {
      const div = document.createElement("div");
      div.className = "post";
      const title = document.createElement("h4");
      title.textContent = p.title;
      title.style.cursor = "pointer";
      title.addEventListener("click", () => showPostDetail(p._id));
      const meta = document.createElement("p");
      meta.className = "muted";
      meta.textContent = `By ${p.author?.username || "unknown"} • ${new Date(
        p.createdAt
      ).toLocaleString()}`;
      const excerpt = document.createElement("p");
      excerpt.textContent =
        p.content?.slice(0, 200) + (p.content?.length > 200 ? "..." : "");
      div.appendChild(title);
      div.appendChild(meta);
      div.appendChild(excerpt);
      list.appendChild(div);
    });
    // pagination
    if (res.page > 1) {
      const b = document.createElement("button");
      b.textContent = "Prev";
      b.addEventListener("click", () => {
        state.page--;
        renderPosts();
      });
      pg.appendChild(b);
    }
    if (res.posts.length === state.limit) {
      const b = document.createElement("button");
      b.textContent = "Next";
      b.addEventListener("click", () => {
        state.page++;
        renderPosts();
      });
      pg.appendChild(b);
    }
  } catch (err) {
    console.error(err);
    el("posts-list").innerHTML = '<p class="muted">Could not load posts</p>';
  }
}

el("btn-search").addEventListener("click", () => {
  state.search = el("search").value.trim();
  renderPosts();
});

el("btn-create-post").addEventListener("click", async () => {
  try {
    const title = el("post-title").value.trim();
    const content = el("post-content").value.trim();
    if (!title || !content) return alert("Title and content required");
    await fetchJSON(api.posts, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ title, content }),
    });
    el("post-title").value = "";
    el("post-content").value = "";
    renderPosts();
  } catch (err) {
    alert(err.data?.message || "Create post failed");
  }
});

// Post detail
async function showPostDetail(id) {
  try {
    const res = await fetchJSON(`${api.posts}/${id}`);
    state.currentPostId = id;
    el("posts-section").style.display = "none";
    el("post-detail").style.display = "block";
    el("detail-title").textContent = res.post.title;
    el("detail-content").textContent = res.post.content;
    el("detail-author").textContent = res.post.author?.username || "unknown";

    // Setup actions
    const btnLike = el("btn-like");
    btnLike.style.display = state.token ? "inline-block" : "none";
    btnLike.onclick = async () => {
      try {
        const r = await fetchJSON(`${api.posts}/${id}/like`, {
          method: "POST",
          headers: authHeaders(),
        });
        alert(r.liked ? "Liked" : "Unliked");
      } catch (e) {
        alert("Like failed");
      }
    };

    // edit/delete if author
    const isAuthor =
      state.user &&
      res.post.author &&
      String(res.post.author._id) === String(state.user.id);
    el("btn-edit-post").style.display = isAuthor ? "inline-block" : "none";
    el("btn-delete-post").style.display = isAuthor ? "inline-block" : "none";
    // Edit handler (simple prompt-based edit)
    el("btn-edit-post").onclick = async () => {
      const newTitle = prompt("Edit title", res.post.title);
      if (newTitle === null) return; // cancelled
      const newContent = prompt("Edit content", res.post.content);
      if (newContent === null) return;
      try {
        const updated = await fetchJSON(`${api.posts}/${id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json", ...authHeaders() },
          body: JSON.stringify({ title: newTitle, content: newContent }),
        });
        alert("Post updated");
        showPostDetail(id);
        renderPosts();
      } catch (err) {
        alert(err.data?.message || "Update failed");
      }
    };

    el("btn-delete-post").onclick = async () => {
      if (!confirm("Delete post?")) return;
      try {
        await fetchJSON(`${api.posts}/${id}`, {
          method: "DELETE",
          headers: authHeaders(),
        });
        alert("Deleted");
        el("btn-back").click();
        renderPosts();
      } catch (e) {
        alert(e.data?.message || `Delete failed (${e.status || "error"})`);
      }
    };

    // comments
    const cl = el("comments-list");
    cl.innerHTML = "";
    res.comments.forEach((c) => {
      const d = document.createElement("div");
      d.className = "comment";
      d.innerHTML = `<p>${c.text}</p><p class="muted">By ${
        c.author?.username || "unknown"
      } • ${new Date(c.createdAt).toLocaleString()}</p>`;
      cl.appendChild(d);
    });

    // show add comment
    el("add-comment").style.display = state.token ? "block" : "none";
  } catch (e) {
    alert("Could not fetch post");
  }
}

el("btn-back").addEventListener("click", () => {
  el("post-detail").style.display = "none";
  el("posts-section").style.display = "block";
  state.currentPostId = null;
});

el("btn-add-comment").addEventListener("click", async () => {
  try {
    const text = el("comment-text").value.trim();
    if (!text) return alert("Enter comment");
    await fetchJSON(`/api/posts/${state.currentPostId}/comments`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...authHeaders() },
      body: JSON.stringify({ text }),
    });
    el("comment-text").value = "";
    showPostDetail(state.currentPostId);
  } catch (e) {
    alert(e.data?.message || "Add comment failed");
  }
});

// Initialize
setAuthUI();
renderPosts();
