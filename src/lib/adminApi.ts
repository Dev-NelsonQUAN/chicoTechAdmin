export interface PropertyRecord {
  _id: string;
  title: string;
  location: string;
  category: string;
  status: string;
  details: string;
  specs: string[];
  images: string[];
  imageUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ClientRecord {
  id: string;
  name: string;
  location: string;
  sector: string;
}

export interface CreatePropertyInput {
  title: string;
  location: string;
  category: string;
  status: string;
  details: string;
  specs: string[];
  images: File[];
}

export interface UpdatePropertyInput {
  id: string;
  title: string;
  location: string;
  category: string;
  status: string;
  details: string;
  specs: string[];
  existingImages: string[];
  newImages: File[];
}

const API_BASE = (
  import.meta.env.VITE_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const TOKEN_KEY = "chico_admin_token";

export function getApiBaseUrl(): string {
  return API_BASE;
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null): void {
  if (typeof window === "undefined") return;
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

function authHeaders(): HeadersInit {
  const token = getAuthToken();
  if (!token || token === "preview-session") return {};
  return { Authorization: `Bearer ${token}` };
}

function normalizeProperty(item: Record<string, unknown>): PropertyRecord {
  const rawImages = Array.isArray(item.images) ? item.images : [];
  const cleanedImages = rawImages
    .filter((img): img is string => typeof img === "string" && img.trim() !== "")
    .map((img) => img.trim());

  if (
    cleanedImages.length === 0 &&
    typeof item.imageUrl === "string" &&
    item.imageUrl.trim() !== ""
  ) {
    cleanedImages.push(item.imageUrl.trim());
  }

  const rawSpecs = Array.isArray(item.specs) ? item.specs : [];
  const cleanedSpecs = rawSpecs.filter(
    (s): s is string => typeof s === "string" && s.trim() !== ""
  );

  return {
    _id: String(item._id ?? item.id ?? ""),
    title: String(item.title ?? ""),
    location: String(item.location ?? ""),
    category: String(item.category ?? "Fabrication"),
    status: String(item.status ?? "Active"),
    details: String(item.details ?? ""),
    specs: cleanedSpecs,
    images: cleanedImages,
    imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
    createdAt: typeof item.createdAt === "string" ? item.createdAt : undefined,
    updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : undefined,
  };
}

export async function loginAdmin(email: string, password: string) {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Login failed (${res.status})`);
  }

  const token = data.token || data.accessToken || data.data?.token;
  if (token) {
    setAuthToken(token);
  }
  return data;
}

export async function registerAdmin(
  name: string,
  email: string,
  password: string,
  adminSecret?: string
) {
  const res = await fetch(`${API_BASE}/api/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, email, password, adminSecret }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Registration failed (${res.status})`);
  }
  return data;
}

// export async function registerAdmin(
//   name: string,
//   email: string,
//   password: string
// ) {
//   const res = await fetch(`${API_BASE}/api/auth/register`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ name, email, password }),
//   });

//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     throw new Error(data.message || `Registration failed (${res.status})`);
//   }
//   return data;
// }

export async function fetchProperties(): Promise<PropertyRecord[]> {
  const res = await fetch(`${API_BASE}/api/projects`, {
    cache: "no-store",
    headers: {
      ...authHeaders(),
    },
  });

  if (!res.ok) {
    throw new Error(`Failed to fetch properties (${res.status})`);
  }

  const raw = await res.json();
  const list = Array.isArray(raw)
    ? raw
    : Array.isArray(raw?.data)
    ? raw.data
    : Array.isArray(raw?.projects)
    ? raw.projects
    : [];

  return list.map((entry: Record<string, unknown>) => normalizeProperty(entry));
}

export async function createProperty(input: CreatePropertyInput) {
  const formData = new FormData();
  formData.append("title", input.title.trim());
  formData.append("location", input.location.trim());
  formData.append("category", input.category.trim());
  formData.append("status", input.status.trim());
  formData.append("details", input.details.trim());
  formData.append("specs", JSON.stringify(input.specs));

  for (const file of input.images) {
    formData.append("images", file);
  }

  const res = await fetch(`${API_BASE}/api/projects`, {
    method: "POST",
    headers: {
      ...authHeaders(),
    },
    body: formData,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Failed to create property (${res.status})`);
  }
  return data;
}

export async function updateProperty(input: UpdatePropertyInput) {
  const hasNewFiles = input.newImages.length > 0;

  let res: Response;
  if (hasNewFiles) {
    const formData = new FormData();
    formData.append("title", input.title.trim());
    formData.append("location", input.location.trim());
    formData.append("category", input.category.trim());
    formData.append("status", input.status.trim());
    formData.append("details", input.details.trim());
    formData.append("specs", JSON.stringify(input.specs));
    formData.append("existingImages", JSON.stringify(input.existingImages));

    for (const file of input.newImages) {
      formData.append("images", file);
    }

    res = await fetch(`${API_BASE}/api/projects/${input.id}`, {
      method: "PUT",
      headers: {
        ...authHeaders(),
      },
      body: formData,
    });
  } else {
    res = await fetch(`${API_BASE}/api/projects/${input.id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        ...authHeaders(),
      },
      body: JSON.stringify({
        title: input.title.trim(),
        location: input.location.trim(),
        category: input.category.trim(),
        status: input.status.trim(),
        details: input.details.trim(),
        specs: input.specs,
        images: input.existingImages,
      }),
    });
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Failed to update property (${res.status})`);

  }
  return data;
}

export async function deleteProperty(id: string) {
  const res = await fetch(`${API_BASE}/api/projects/${id}`, {
    method: "DELETE",
    headers: {
      ...authHeaders(),
    },
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.message || `Failed to delete property (${res.status})`);
  }
  return data;
}


// export interface PropertyRecord {
//   _id: string;
//   title: string;
//   location: string;
//   category: string;
//   status: string;
//   details: string;
//   specs: string[];
//   images: string[];
//   imageUrl?: string;
//   createdAt?: string;
//   updatedAt?: string;
// }

// export interface ClientRecord {
//   id: string;
//   name: string;
//   location: string;
//   sector: string;
// }

// export interface CreatePropertyInput {
//   title: string;
//   location: string;
//   category: string;
//   status: string;
//   details: string;
//   specs: string[];
//   images: File[];
// }

// const API_BASE = (
//   import.meta.env.VITE_API_URL || "http://localhost:5000"
// ).replace(/\/$/, "");

// const TOKEN_KEY = "chico_admin_token";

// export function getApiBaseUrl(): string {
//   return API_BASE;
// }

// export function getAuthToken(): string | null {
//   if (typeof window === "undefined") return null;
//   return localStorage.getItem(TOKEN_KEY);
// }

// export function setAuthToken(token: string | null): void {
//   if (typeof window === "undefined") return;
//   if (token) {
//     localStorage.setItem(TOKEN_KEY, token);
//   } else {
//     localStorage.removeItem(TOKEN_KEY);
//   }
// }

// function authHeaders(): HeadersInit {
//   const token = getAuthToken();
//   if (!token || token === "preview-session") return {};
//   return { Authorization: `Bearer ${token}` };
// }

// function normalizeProperty(item: Record<string, unknown>): PropertyRecord {
//   const rawImages = Array.isArray(item.images) ? item.images : [];
//   const cleanedImages = rawImages
//     .filter((img): img is string => typeof img === "string" && img.trim() !== "")
//     .map((img) => img.trim());

//   if (
//     cleanedImages.length === 0 &&
//     typeof item.imageUrl === "string" &&
//     item.imageUrl.trim() !== ""
//   ) {
//     cleanedImages.push(item.imageUrl.trim());
//   }

//   const rawSpecs = Array.isArray(item.specs) ? item.specs : [];
//   const cleanedSpecs = rawSpecs.filter(
//     (s): s is string => typeof s === "string" && s.trim() !== ""
//   );

//   return {
//     _id: String(item._id ?? item.id ?? ""),
//     title: String(item.title ?? ""),
//     location: String(item.location ?? ""),
//     category: String(item.category ?? "Fabrication"),
//     status: String(item.status ?? "Active"),
//     details: String(item.details ?? ""),
//     specs: cleanedSpecs,
//     images: cleanedImages,
//     imageUrl: typeof item.imageUrl === "string" ? item.imageUrl : undefined,
//     createdAt: typeof item.createdAt === "string" ? item.createdAt : undefined,
//     updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : undefined,
//   };
// }

// export async function loginAdmin(email: string, password: string) {
//   const res = await fetch(`${API_BASE}/api/auth/login`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ email, password }),
//   });

//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     throw new Error(data.message || `Login failed (${res.status})`);
//   }

//   const token = data.token || data.accessToken || data.data?.token;
//   if (token) {
//     setAuthToken(token);
//   }
//   return data;
// }

// export async function registerAdmin(
//   name: string,
//   email: string,
//   password: string
// ) {
//   const res = await fetch(`${API_BASE}/api/auth/register`, {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({ name, email, password }),
//   });

//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     throw new Error(data.message || `Registration failed (${res.status})`);
//   }
//   return data;
// }

// export async function fetchProperties(): Promise<PropertyRecord[]> {
//   const res = await fetch(`${API_BASE}/api/projects`, {
//     cache: "no-store",
//     headers: {
//       ...authHeaders(),
//     },
//   });

//   if (!res.ok) {
//     throw new Error(`Failed to fetch properties (${res.status})`);
//   }

//   const raw = await res.json();
//   const list = Array.isArray(raw)
//     ? raw
//     : Array.isArray(raw?.data)
//     ? raw.data
//     : Array.isArray(raw?.projects)
//     ? raw.projects
//     : [];

//   return list.map((entry: Record<string, unknown>) => normalizeProperty(entry));
// }

// export async function createProperty(input: CreatePropertyInput) {
//   const formData = new FormData();
//   formData.append("title", input.title.trim());
//   formData.append("location", input.location.trim());
//   formData.append("category", input.category.trim());
//   formData.append("status", input.status.trim());
//   formData.append("details", input.details.trim());
//   formData.append("specs", JSON.stringify(input.specs));

//   for (const file of input.images) {
//     formData.append("images", file);
//   }

//   const res = await fetch(`${API_BASE}/api/projects`, {
//     method: "POST",
//     headers: {
//       ...authHeaders(),
//     },
//     body: formData,
//   });

//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     throw new Error(data.message || `Failed to create property (${res.status})`);
//   }
//   return data;
// }

// export async function deleteProperty(id: string) {
//   const res = await fetch(`${API_BASE}/api/projects/${id}`, {
//     method: "DELETE",
//     headers: {
//       ...authHeaders(),
//     },
//   });

//   const data = await res.json().catch(() => ({}));
//   if (!res.ok) {
//     throw new Error(data.message || `Failed to delete property (${res.status})`);
//   }
//   return data;
// }