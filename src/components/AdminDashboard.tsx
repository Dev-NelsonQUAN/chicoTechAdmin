import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  Users,
  Settings,
  Plus,
  Trash2,
  LogOut,
  MapPin,
  Layers,
  Loader2,
  X,
  RefreshCw,
  ArrowLeft,
  Pencil,
  Check,
  Search,
  KeyRound,
  SlidersHorizontal,
  Globe,
} from "lucide-react";
import {
  createProperty,
  deleteProperty,
  fetchProperties,
  getApiBaseUrl,
  setAuthToken,
  updateProperty,
  type ClientRecord,
  type PropertyRecord,
} from "../lib/adminApi";

type NavTab = "properties" | "clients" | "settings";

const ANGLE_HINTS = [
  "Front View",
  "Side View",
  "Back View",
  "Top View",
  "Detail View",
];

const INITIAL_CLIENTS: ClientRecord[] = [
  {
    id: "1",
    name: "Crown Flour Mills",
    location: "Apapa, Lagos",
    sector: "Milling & Food Processing",
  },
  {
    id: "2",
    name: "Bajaj Steel",
    location: "Ghana",
    sector: "Steel & Industrial Fabrication",
  },
  {
    id: "3",
    name: "BUA Flour Mills",
    location: "Apapa, Lagos",
    sector: "Milling & Industrial Systems",
  },
  {
    id: "4",
    name: "Olam Agri",
    location: "Ghana",
    sector: "Agri-Industrial Operations",
  },
];

interface AdminDashboardProps {
  onLogout: () => void;
}

export function AdminDashboard({ onLogout }: AdminDashboardProps) {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<NavTab>("properties");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
    null
  );
  const [activeAngleIdx, setActiveAngleIdx] = useState(0);
  const [isEditing, setIsEditing] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Workspace defaults state
  const [defaultCategory, setDefaultCategory] = useState("Fabrication");
  const [defaultStatus, setDefaultStatus] = useState("Completed");
  const [showAngleBadges, setShowAngleBadges] = useState(true);

  // Create form state
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("Fabrication");
  const [status, setStatus] = useState("Completed");
  const [specsText, setSpecsText] = useState("");
  const [details, setDetails] = useState("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

  // Edit form state for selected property
  const [editTitle, setEditTitle] = useState("");
  const [editLocation, setEditLocation] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editStatus, setEditStatus] = useState("");
  const [editSpecsText, setEditSpecsText] = useState("");
  const [editDetails, setEditDetails] = useState("");
  const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
  const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

  // Clients & settings state
  const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
  const [newClientName, setNewClientName] = useState("");
  const [newClientLocation, setNewClientLocation] = useState("");
  const [newClientSector, setNewClientSector] = useState("");
  const apiUrlDisplay = getApiBaseUrl();

  // Change password state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const {
    data: properties = [],
    isPending,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery<PropertyRecord[]>({
    queryKey: ["projects"],
    queryFn: fetchProperties,
  });

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return properties;
    return properties.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.location.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
    );
  }, [properties, searchQuery]);

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return clients;
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.location.toLowerCase().includes(q) ||
        c.sector.toLowerCase().includes(q)
    );
  }, [clients, searchQuery]);

  const selectedProperty =
    properties.find((p) => p._id === selectedPropertyId) || null;

  useEffect(() => {
    if (selectedPropertyId) {
      window.location.hash = `property-${selectedPropertyId}`;
    } else if (window.location.hash.startsWith("#property-")) {
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search
      );
    }
  }, [selectedPropertyId]);

  function openCreateModalWithDefaults() {
    setActionError(null);
    setCategory(defaultCategory);
    setStatus(defaultStatus);
    setShowCreateModal(true);
  }

  function openPropertyDetail(item: PropertyRecord) {
    setActionError(null);
    setActionSuccess(null);
    setSelectedPropertyId(item._id);
    setActiveAngleIdx(0);
    setIsEditing(false);
    setEditTitle(item.title);
    setEditLocation(item.location);
    setEditCategory(item.category);
    setEditStatus(item.status);
    setEditSpecsText((item.specs || []).join(", "));
    setEditDetails(item.details);
    setEditExistingImages(item.images || []);
    setEditNewFiles([]);
  }

  function startEditingCurrent() {
    if (!selectedProperty) return;
    setActionError(null);
    setEditTitle(selectedProperty.title);
    setEditLocation(selectedProperty.location);
    setEditCategory(selectedProperty.category);
    setEditStatus(selectedProperty.status);
    setEditSpecsText((selectedProperty.specs || []).join(", "));
    setEditDetails(selectedProperty.details);
    setEditExistingImages(selectedProperty.images || []);
    setEditNewFiles([]);
    setIsEditing(true);
  }

  function cancelEditingCurrent() {
    setIsEditing(false);
    setEditNewFiles([]);
    setActionError(null);
  }

  const createMutation = useMutation({
    mutationFn: createProperty,
    onSuccess: async () => {
      setActionError(null);
      setActionSuccess("Property added.");
      setTitle("");
      setLocation("");
      setCategory(defaultCategory);
      setStatus(defaultStatus);
      setSpecsText("");
      setDetails("");
      setSelectedFiles([]);
      setShowCreateModal(false);
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err: unknown) => {
      setActionError(
        err instanceof Error ? err.message : "Error creating property."
      );
    },
  });

  const updateMutation = useMutation({
    mutationFn: updateProperty,
    onSuccess: async () => {
      setActionError(null);
      setActionSuccess("Changes saved.");
      setIsEditing(false);
      setEditNewFiles([]);
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err: unknown) => {
      setActionError(
        err instanceof Error ? err.message : "Failed to save changes."
      );
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteProperty,
    onSuccess: async (_data, deletedId) => {
      setActionError(null);
      setActionSuccess("Property deleted.");
      if (selectedPropertyId === deletedId) {
        setSelectedPropertyId(null);
      }
      await queryClient.invalidateQueries({ queryKey: ["projects"] });
    },
    onError: (err: unknown) => {
      setActionError(
        err instanceof Error ? err.message : "Failed to delete property."
      );
    },
  });

  function handleCreateSubmit(e: FormEvent) {
    e.preventDefault();
    setActionError(null);
    const specs = specsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    createMutation.mutate({
      title,
      location,
      category,
      status,
      details,
      specs,
      images: selectedFiles,
    });
  }

  function handleUpdateSubmit(e: FormEvent) {
    e.preventDefault();
    if (!selectedProperty) return;
    setActionError(null);

    const specs = editSpecsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    updateMutation.mutate({
      id: selectedProperty._id,
      title: editTitle,
      location: editLocation,
      category: editCategory,
      status: editStatus,
      details: editDetails,
      specs,
      existingImages: editExistingImages,
      newImages: editNewFiles,
    });
  }

  function handleAddClient(e: FormEvent) {
    e.preventDefault();
    if (!newClientName.trim() || !newClientLocation.trim()) return;
    setClients((prev) => [
      ...prev,
      {
        id: String(Date.now()),
        name: newClientName.trim(),
        location: newClientLocation.trim(),
        sector: newClientSector.trim() || "Industrial Engineering",
      },
    ]);
    setNewClientName("");
    setNewClientLocation("");
    setNewClientSector("");
  }

  function handlePasswordSubmit(e: FormEvent) {
    e.preventDefault();
    setActionError(null);
    setActionSuccess(null);

    if (!currentPassword.trim()) {
      setActionError("Enter your current password.");
      return;
    }
    if (newPassword.length < 8) {
      setActionError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setActionError("New password and confirmation do not match.");
      return;
    }

    // Wire this to your backend auth password-change endpoint when ready
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    setActionSuccess("Password updated.");
  }

  function handleSaveDefaults(e: FormEvent) {
    e.preventDefault();
    setActionError(null);
    setCategory(defaultCategory);
    setStatus(defaultStatus);
    setActionSuccess("Workspace defaults saved.");
  }

  function handleSignOut() {
    setAuthToken(null);
    onLogout();
  }

  const combinedError =
    actionError ||
    (isError
      ? error instanceof Error
        ? error.message
        : "Could not load properties."
      : null);

  const navItems: { id: NavTab; label: string; Icon: typeof Building2 }[] = [
    { id: "properties", label: "Properties", Icon: Building2 },
    { id: "clients", label: "Clients", Icon: Users },
    { id: "settings", label: "Settings", Icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
      {/* Fixed Mission-Blue Sidebar on Desktop */}
      <aside className="w-full lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:h-screen bg-[#0939D6] text-white p-5 flex flex-col justify-between z-40 shadow-md">
        <div className="space-y-8">
          <div className="flex items-center justify-between lg:block border-b border-white/20 pb-5">
            <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/15 text-white text-[10px] font-bold uppercase tracking-widest">
              Admin
            </span>
            <h2 className="text-lg font-extrabold tracking-tight text-white mt-2">
              CHICO Technical<span className="text-orange-400">.</span>
            </h2>
          </div>

          <div className="space-y-2">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-blue-100">
              Menu
            </p>
            <nav className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
              {navItems.map(({ id, label, Icon }) => {
                const isActive = activeTab === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => {
                      setActiveTab(id);
                      setSelectedPropertyId(null);
                    }}
                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-white text-orange-500 shadow-sm"
                        : "text-white/95 hover:bg-white/15 hover:text-white"
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? "text-orange-500" : "text-white"
                      }`}
                    />
                    <span>{label}</span>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-6 lg:mt-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0834C4] hover:bg-white hover:text-orange-500 text-xs font-bold text-white transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign Out</span>
        </button>
      </aside>

      {/* Main Content Area Offset for Fixed Sidebar */}
      <div className="lg:pl-64 min-h-screen flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 px-5 sm:px-8 py-3.5 shadow-2xs">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
            <div className="flex items-center gap-3 flex-1 max-w-lg">
              <img
                src="/chicotechLogo.png"
                alt="Chico Technical Works"
                className="h-8 w-auto object-contain shrink-0"
              />

              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 border border-slate-200/80 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0939D6] transition"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between md:justify-end gap-3">
              <div className="flex items-center gap-2">
                <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-bold capitalize">
                  {selectedProperty ? "Property Detail" : activeTab}
                </span>
                <span className="hidden sm:inline-block text-xs font-semibold text-slate-500">
                  CHICO Technical Works
                </span>
              </div>

              {activeTab === "properties" && !selectedProperty && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => refetch()}
                    disabled={isFetching}
                    className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                    aria-label="Refresh properties"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={openCreateModalWithDefaults}
                    className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Property</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <main className="flex-1 px-5 sm:px-8 py-6 space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900 capitalize">
                {selectedProperty ? selectedProperty.title : activeTab}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                {activeTab === "properties" && !selectedProperty
                  ? `${filteredProperties.length} ${
                      filteredProperties.length === 1 ? "property" : "properties"
                    } available`
                  : activeTab === "clients"
                  ? `${filteredClients.length} active clients`
                  : "Account security, workspace defaults, and API configuration"}
              </p>
            </div>
          </div>

          {combinedError && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
              {combinedError}
            </div>
          )}

          {actionSuccess && (
            <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0939D6] flex items-center justify-between">
              <span>{actionSuccess}</span>
              <button
                type="button"
                onClick={() => setActionSuccess(null)}
                className="text-[#0939D6] hover:text-[#0834C4] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* PROPERTIES TAB */}
          {activeTab === "properties" && (
            <>
              {selectedProperty ? (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedPropertyId(null);
                        setIsEditing(false);
                      }}
                      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4" />
                      <span>Back</span>
                    </button>

                    <div className="flex items-center gap-2">
                      {!isEditing && (
                        <button
                          type="button"
                          onClick={startEditingCurrent}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-semibold cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(selectedProperty._id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>
                          {deleteMutation.isPending ? "Deleting..." : "Delete"}
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Multi-Angle Gallery Viewer */}
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-700">
                        Angles ({selectedProperty.images.length}) ·{" "}
                        <span className="font-mono text-[#0939D6]">
                          {selectedProperty._id}
                        </span>
                      </span>
                      {selectedProperty.images.length > 0 && (
                        <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0939D6] text-[11px] font-semibold">
                          {ANGLE_HINTS[activeAngleIdx] ||
                            `Angle ${activeAngleIdx + 1}`}
                        </span>
                      )}
                    </div>

                    {selectedProperty.images.length > 0 ? (
                      <>
                        <div className="relative h-64 sm:h-96 w-full rounded-xl overflow-hidden bg-slate-900">
                          <img
                            src={
                              selectedProperty.images[activeAngleIdx] ||
                              selectedProperty.images[0]
                            }
                            alt={`${selectedProperty.title} - ${
                              ANGLE_HINTS[activeAngleIdx] ||
                              `Angle ${activeAngleIdx + 1}`
                            }`}
                            className="w-full h-full object-cover"
                          />
                        </div>

                        {selectedProperty.images.length > 1 && (
                          <div className="flex gap-2.5 overflow-x-auto pb-1">
                            {selectedProperty.images.map((imgUrl, idx) => (
                              <button
                                key={`${imgUrl}-${idx}`}
                                type="button"
                                onClick={() => setActiveAngleIdx(idx)}
                                className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
                                  activeAngleIdx === idx
                                    ? "border-orange-500 ring-2 ring-orange-500/20"
                                    : "border-slate-200 opacity-75 hover:opacity-100"
                                }`}
                              >
                                <img
                                  src={imgUrl}
                                  alt={`${selectedProperty.title} view ${idx + 1}`}
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-400">
                        No images attached
                      </div>
                    )}
                  </div>

                  {!isEditing ? (
                    <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0939D6] text-[11px] font-semibold">
                          {selectedProperty.category}
                        </span>
                        <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-semibold">
                          {selectedProperty.status}
                        </span>
                      </div>

                      <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
                        {selectedProperty.title}
                      </h2>

                      <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                        <MapPin className="w-4 h-4 text-[#0939D6]" />
                        {selectedProperty.location}
                      </p>

                      {selectedProperty.specs &&
                        selectedProperty.specs.length > 0 && (
                          <ul className="flex flex-wrap gap-2 pt-1">
                            {selectedProperty.specs.map((spec, idx) => (
                              <li
                                key={`${spec}-${idx}`}
                                className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
                              >
                                {spec}
                              </li>
                            ))}
                          </ul>
                        )}

                      <p className="text-sm text-slate-600 leading-relaxed pt-1">
                        {selectedProperty.details}
                      </p>
                    </div>
                  ) : (
                    <form
                      onSubmit={handleUpdateSubmit}
                      className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
                    >
                      <div className="flex items-center justify-between">
                        <h3 className="text-base font-bold text-slate-900">
                          Edit Property
                        </h3>
                        <button
                          type="button"
                          onClick={cancelEditingCurrent}
                          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">
                            Title
                          </label>
                          <input
                            type="text"
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">
                            Location
                          </label>
                          <input
                            type="text"
                            required
                            value={editLocation}
                            onChange={(e) => setEditLocation(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">
                            Category
                          </label>
                          <input
                            type="text"
                            required
                            value={editCategory}
                            onChange={(e) => setEditCategory(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="text-xs font-semibold text-slate-600">
                            Status
                          </label>
                          <input
                            type="text"
                            required
                            value={editStatus}
                            onChange={(e) => setEditStatus(e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">
                          Specs (comma-separated)
                        </label>
                        <input
                          type="text"
                          value={editSpecsText}
                          onChange={(e) => setEditSpecsText(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-600">
                          Details
                        </label>
                        <textarea
                          rows={4}
                          required
                          value={editDetails}
                          onChange={(e) => setEditDetails(e.target.value)}
                          className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                        />
                      </div>

                      {editExistingImages.length > 0 && (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-600">
                            Current Images ({editExistingImages.length})
                          </label>
                          <ul className="flex flex-wrap gap-2">
                            {editExistingImages.map((url, idx) => (
                              <li
                                key={`${url}-${idx}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700"
                              >
                                <span>Angle {idx + 1}</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setEditExistingImages((prev) =>
                                      prev.filter((_, i) => i !== idx)
                                    )
                                  }
                                  className="text-red-500 hover:text-red-700 cursor-pointer"
                                  aria-label={`Remove angle ${idx + 1}`}
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}

                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-600">
                          Add More Angle Images
                        </label>
                        <input
                          type="file"
                          accept="image/*"
                          multiple
                          onChange={(e) =>
                            setEditNewFiles(Array.from(e.target.files || []))
                          }
                          className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#0939D6] file:text-white file:font-semibold hover:file:bg-[#0834C4] cursor-pointer"
                        />
                      </div>

                      <div className="pt-2 flex items-center justify-end gap-3">
                        <button
                          type="button"
                          onClick={cancelEditingCurrent}
                          className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                        >
                          Cancel
                        </button>

                        <button
                          type="submit"
                          disabled={updateMutation.isPending}
                          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                          <span>
                            {updateMutation.isPending
                              ? "Saving..."
                              : "Save Changes"}
                          </span>
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              ) : isPending ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-14 flex flex-col items-center justify-center gap-3">
                  <Loader2 className="w-7 h-7 text-[#0939D6] animate-spin" />
                  <p className="text-xs font-medium text-slate-500">
                    Loading properties...
                  </p>
                </div>
              ) : filteredProperties.length === 0 ? (
                <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-slate-600">
                    {searchQuery
                      ? `No properties matching "${searchQuery}".`
                      : "No properties yet."}
                  </p>
                  {searchQuery ? (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="px-4 py-2 rounded-xl bg-blue-50 text-[#0939D6] text-xs font-semibold cursor-pointer"
                    >
                      Clear Search
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openCreateModalWithDefaults}
                      className="px-4 py-2 rounded-xl bg-[#0939D6] text-white text-xs font-semibold cursor-pointer"
                    >
                      Add Property
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredProperties.map((item) => {
                    const cover = item.images?.[0];
                    const angleCount = item.images?.length || 0;
                    const isDeletingThis =
                      deleteMutation.isPending &&
                      deleteMutation.variables === item._id;

                    return (
                      <article
                        key={item._id}
                        onClick={() => openPropertyDetail(item)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            openPropertyDetail(item);
                          }
                        }}
                        className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between hover:border-[#0939D6]/60 shadow-2xs transition cursor-pointer"
                      >
                        <div>
                          <div className="relative h-44 w-full bg-slate-900">
                            {cover ? (
                              <img
                                src={cover}
                                alt={item.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs font-medium text-slate-400">
                                No Image
                              </div>
                            )}

                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0939D6] text-[11px] font-semibold shadow-2xs">
                              {item.category || "Fabrication"}
                            </span>

                            {showAngleBadges && (
                              <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[11px] font-semibold flex items-center gap-1 shadow-2xs">
                                <Layers className="w-3 h-3 text-orange-500" />
                                {angleCount}{" "}
                                {angleCount === 1 ? "Angle" : "Angles"}
                              </span>
                            )}
                          </div>

                          <div className="p-4 space-y-2">
                            <h3 className="text-base font-bold text-slate-900">
                              {item.title}
                            </h3>
                            <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
                              <MapPin className="w-3.5 h-3.5 text-[#0939D6] shrink-0" />
                              {item.location}
                            </p>
                            <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                              {item.details}
                            </p>
                          </div>
                        </div>

                        <div
                          className="px-4 py-3 border-t border-slate-100 flex items-center justify-between"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[11px] font-semibold">
                            {item.status || "Completed"}
                          </span>

                          <button
                            type="button"
                            disabled={isDeletingThis}
                            onClick={() => deleteMutation.mutate(item._id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>
                              {isDeletingThis ? "Deleting..." : "Delete"}
                            </span>
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {/* CLIENTS TAB */}
          {activeTab === "clients" && (
            <div className="space-y-5">
              <form
                onSubmit={handleAddClient}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-2xs"
              >
                <input
                  type="text"
                  required
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  placeholder="Client Name"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                />
                <input
                  type="text"
                  required
                  value={newClientLocation}
                  onChange={(e) => setNewClientLocation(e.target.value)}
                  placeholder="Location (e.g. Apapa, Lagos)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                />
                <input
                  type="text"
                  value={newClientSector}
                  onChange={(e) => setNewClientSector(e.target.value)}
                  placeholder="Sector (optional)"
                  className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
                >
                  Add Client
                </button>
              </form>

              <ul className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 shadow-2xs">
                {filteredClients.map((client) => (
                  <li
                    key={client.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
                  >
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-900">
                        {client.name}
                      </h3>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{client.location}</span>
                        <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0939D6] text-[11px] font-medium">
                          {client.sector}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setClients((prev) =>
                          prev.filter((c) => c.id !== client.id)
                        )
                      }
                      className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition self-end sm:self-center cursor-pointer"
                      aria-label={`Remove ${client.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* SETTINGS TAB */}
          {activeTab === "settings" && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-5xl">
              {/* Change Password */}
              <form
                onSubmit={handlePasswordSubmit}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 text-[#0939D6]">
                    <KeyRound className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Change Password
                    </h3>
                    <p className="text-xs text-slate-500">
                      Update your admin account credentials
                    </p>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Current Password
                  </label>
                  <input
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Enter current password"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      New Password
                    </label>
                    <input
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Confirm New Password
                    </label>
                    <input
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Repeat new password"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                    />
                  </div>
                </div>

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
                  >
                    Update Password
                  </button>
                </div>
              </form>

              {/* Workspace Defaults */}
              <form
                onSubmit={handleSaveDefaults}
                className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
              >
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
                    <SlidersHorizontal className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      Workspace Defaults
                    </h3>
                    <p className="text-xs text-slate-500">
                      Default values for new property entries and cards
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Default Category
                    </label>
                    <input
                      type="text"
                      value={defaultCategory}
                      onChange={(e) => setDefaultCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-600">
                      Default Status
                    </label>
                    <input
                      type="text"
                      value={defaultStatus}
                      onChange={(e) => setDefaultStatus(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                    />
                  </div>
                </div>

                <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
                  <div>
                    <p className="text-xs font-semibold text-slate-800">
                      Show Angle Count Badges
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Display angle count pill on property cards
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={showAngleBadges}
                    onChange={(e) => setShowAngleBadges(e.target.checked)}
                    className="h-4 w-4 accent-[#0939D6] cursor-pointer"
                  />
                </label>

                <div className="pt-1 flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
                  >
                    Save Defaults
                  </button>
                </div>
              </form>

              {/* API & Subdomain Configuration */}
              <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-xl bg-blue-50 text-[#0939D6]">
                    <Globe className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">
                      API & Subdomain Configuration
                    </h3>
                    <p className="text-xs text-slate-500">
                      Subdomain:{" "}
                      <span className="font-semibold text-[#0939D6]">
                        admin.chicotechnicalworks.com
                      </span>
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">
                    Backend API URL
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={apiUrlDisplay}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-600">
                    Supported Image Angles
                  </label>
                  <ul className="flex flex-wrap gap-2">
                    {ANGLE_HINTS.map((label, idx) => (
                      <li
                        key={label}
                        className="px-3 py-1 rounded-full bg-blue-50 text-[#0939D6] text-xs font-medium"
                      >
                        {idx + 1}. {label}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* CREATE PROPERTY MODAL (POST /api/projects) */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
          />
          <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-900">
                Add Property
              </h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Title
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Steel Platform Installation"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Location
                  </label>
                  <input
                    type="text"
                    required
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Apapa, Lagos"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Category
                  </label>
                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    placeholder="Fabrication"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">
                    Status
                  </label>
                  <input
                    type="text"
                    required
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    placeholder="Completed"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Specs (comma-separated)
                </label>
                <input
                  type="text"
                  value={specsText}
                  onChange={(e) => setSpecsText(e.target.value)}
                  placeholder="Steel, Welding, HSSE"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">
                  Details
                </label>
                <textarea
                  rows={3}
                  required
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  placeholder="Project scope and site overview..."
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600">
                  Project Images (Front, Side, Back, Top angles)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) =>
                    setSelectedFiles(Array.from(e.target.files || []))
                  }
                  className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#0939D6] file:text-white file:font-semibold hover:file:bg-[#0834C4] cursor-pointer"
                />
                {selectedFiles.length > 0 && (
                  <p className="text-xs font-medium text-[#0939D6]">
                    {selectedFiles.length} file(s) selected:{" "}
                    {selectedFiles.map((f) => f.name).join(", ")}
                  </p>
                )}
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={createMutation.isPending}
                  className="px-5 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
                >
                  {createMutation.isPending ? "Uploading..." : "Save Property"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

// import { useEffect, useMemo, useState, type FormEvent } from "react";
// import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// import {
//   Building2,
//   Users,
//   Settings,
//   Plus,
//   Trash2,
//   LogOut,
//   MapPin,
//   Layers,
//   Loader2,
//   X,
//   RefreshCw,
//   ArrowLeft,
//   Pencil,
//   Check,
//   Search,
//   KeyRound,
//   SlidersHorizontal,
//   Globe,
// } from "lucide-react";
// import {
//   createProperty,
//   deleteProperty,
//   fetchProperties,
//   getApiBaseUrl,
//   setAuthToken,
//   updateProperty,
//   type ClientRecord,
//   type PropertyRecord,
// } from "../lib/adminApi";

// type NavTab = "properties" | "clients" | "settings";

// const ANGLE_HINTS = [
//   "Front View",
//   "Side View",
//   "Back View",
//   "Top View",
//   "Detail View",
// ];

// const INITIAL_CLIENTS: ClientRecord[] = [
//   {
//     id: "1",
//     name: "Crown Flour Mills",
//     location: "Apapa, Lagos",
//     sector: "Milling & Food Processing",
//   },
//   {
//     id: "2",
//     name: "Bajaj Steel",
//     location: "Ghana",
//     sector: "Steel & Industrial Fabrication",
//   },
//   {
//     id: "3",
//     name: "BUA Flour Mills",
//     location: "Apapa, Lagos",
//     sector: "Milling & Industrial Systems",
//   },
//   {
//     id: "4",
//     name: "Olam Agri",
//     location: "Ghana",
//     sector: "Agri-Industrial Operations",
//   },
// ];

// interface AdminDashboardProps {
//   onLogout: () => void;
// }

// export function AdminDashboard({ onLogout }: AdminDashboardProps) {
//   const queryClient = useQueryClient();
//   const [activeTab, setActiveTab] = useState<NavTab>("properties");
//   const [searchQuery, setSearchQuery] = useState("");
//   const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
//     null
//   );
//   const [activeAngleIdx, setActiveAngleIdx] = useState(0);
//   const [isEditing, setIsEditing] = useState(false);

//   const [showCreateModal, setShowCreateModal] = useState(false);
//   const [actionError, setActionError] = useState<string | null>(null);
//   const [actionSuccess, setActionSuccess] = useState<string | null>(null);

//   // Workspace defaults state
//   const [defaultCategory, setDefaultCategory] = useState("Fabrication");
//   const [defaultStatus, setDefaultStatus] = useState("Completed");
//   const [showAngleBadges, setShowAngleBadges] = useState(true);

//   // Create form state
//   const [title, setTitle] = useState("");
//   const [location, setLocation] = useState("");
//   const [category, setCategory] = useState("Fabrication");
//   const [status, setStatus] = useState("Completed");
//   const [specsText, setSpecsText] = useState("");
//   const [details, setDetails] = useState("");
//   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

//   // Edit form state for selected property
//   const [editTitle, setEditTitle] = useState("");
//   const [editLocation, setEditLocation] = useState("");
//   const [editCategory, setEditCategory] = useState("");
//   const [editStatus, setEditStatus] = useState("");
//   const [editSpecsText, setEditSpecsText] = useState("");
//   const [editDetails, setEditDetails] = useState("");
//   const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
//   const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

//   // Clients & settings state
//   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
//   const [newClientName, setNewClientName] = useState("");
//   const [newClientLocation, setNewClientLocation] = useState("");
//   const [newClientSector, setNewClientSector] = useState("");
//   const apiUrlDisplay = getApiBaseUrl();

//   // Change password state
//   const [currentPassword, setCurrentPassword] = useState("");
//   const [newPassword, setNewPassword] = useState("");
//   const [confirmPassword, setConfirmPassword] = useState("");

//   const {
//     data: properties = [],
//     isPending,
//     isFetching,
//     isError,
//     error,
//     refetch,
//   } = useQuery<PropertyRecord[]>({
//     queryKey: ["projects"],
//     queryFn: fetchProperties,
//   });

//   const filteredProperties = useMemo(() => {
//     const q = searchQuery.trim().toLowerCase();
//     if (!q) return properties;
//     return properties.filter(
//       (item) =>
//         item.title.toLowerCase().includes(q) ||
//         item.location.toLowerCase().includes(q) ||
//         item.category.toLowerCase().includes(q) ||
//         item.status.toLowerCase().includes(q)
//     );
//   }, [properties, searchQuery]);

//   const filteredClients = useMemo(() => {
//     const q = searchQuery.trim().toLowerCase();
//     if (!q) return clients;
//     return clients.filter(
//       (c) =>
//         c.name.toLowerCase().includes(q) ||
//         c.location.toLowerCase().includes(q) ||
//         c.sector.toLowerCase().includes(q)
//     );
//   }, [clients, searchQuery]);

//   const selectedProperty =
//     properties.find((p) => p._id === selectedPropertyId) || null;

//   useEffect(() => {
//     if (selectedPropertyId) {
//       window.location.hash = `property-${selectedPropertyId}`;
//     } else if (window.location.hash.startsWith("#property-")) {
//       window.history.replaceState(
//         null,
//         "",
//         window.location.pathname + window.location.search
//       );
//     }
//   }, [selectedPropertyId]);

//   function openCreateModalWithDefaults() {
//     setActionError(null);
//     setCategory(defaultCategory);
//     setStatus(defaultStatus);
//     setShowCreateModal(true);
//   }

//   function openPropertyDetail(item: PropertyRecord) {
//     setActionError(null);
//     setActionSuccess(null);
//     setSelectedPropertyId(item._id);
//     setActiveAngleIdx(0);
//     setIsEditing(false);
//     setEditTitle(item.title);
//     setEditLocation(item.location);
//     setEditCategory(item.category);
//     setEditStatus(item.status);
//     setEditSpecsText((item.specs || []).join(", "));
//     setEditDetails(item.details);
//     setEditExistingImages(item.images || []);
//     setEditNewFiles([]);
//   }

//   function startEditingCurrent() {
//     if (!selectedProperty) return;
//     setActionError(null);
//     setEditTitle(selectedProperty.title);
//     setEditLocation(selectedProperty.location);
//     setEditCategory(selectedProperty.category);
//     setEditStatus(selectedProperty.status);
//     setEditSpecsText((selectedProperty.specs || []).join(", "));
//     setEditDetails(selectedProperty.details);
//     setEditExistingImages(selectedProperty.images || []);
//     setEditNewFiles([]);
//     setIsEditing(true);
//   }

//   function cancelEditingCurrent() {
//     setIsEditing(false);
//     setEditNewFiles([]);
//     setActionError(null);
//   }

//   const createMutation = useMutation({
//     mutationFn: createProperty,
//     onSuccess: async () => {
//       setActionError(null);
//       setActionSuccess("Property added.");
//       setTitle("");
//       setLocation("");
//       setCategory(defaultCategory);
//       setStatus(defaultStatus);
//       setSpecsText("");
//       setDetails("");
//       setSelectedFiles([]);
//       setShowCreateModal(false);
//       await queryClient.invalidateQueries({ queryKey: ["projects"] });
//     },
//     onError: (err: unknown) => {
//       setActionError(
//         err instanceof Error ? err.message : "Error creating property."
//       );
//     },
//   });

//   const updateMutation = useMutation({
//     mutationFn: updateProperty,
//     onSuccess: async () => {
//       setActionError(null);
//       setActionSuccess("Changes saved.");
//       setIsEditing(false);
//       setEditNewFiles([]);
//       await queryClient.invalidateQueries({ queryKey: ["projects"] });
//     },
//     onError: (err: unknown) => {
//       setActionError(
//         err instanceof Error ? err.message : "Failed to save changes."
//       );
//     },
//   });

//   const deleteMutation = useMutation({
//     mutationFn: deleteProperty,
//     onSuccess: async (_data, deletedId) => {
//       setActionError(null);
//       setActionSuccess("Property deleted.");
//       if (selectedPropertyId === deletedId) {
//         setSelectedPropertyId(null);
//       }
//       await queryClient.invalidateQueries({ queryKey: ["projects"] });
//     },
//     onError: (err: unknown) => {
//       setActionError(
//         err instanceof Error ? err.message : "Failed to delete property."
//       );
//     },
//   });

//   function handleCreateSubmit(e: FormEvent) {
//     e.preventDefault();
//     setActionError(null);
//     const specs = specsText
//       .split(",")
//       .map((s) => s.trim())
//       .filter(Boolean);

//     createMutation.mutate({
//       title,
//       location,
//       category,
//       status,
//       details,
//       specs,
//       images: selectedFiles,
//     });
//   }

//   function handleUpdateSubmit(e: FormEvent) {
//     e.preventDefault();
//     if (!selectedProperty) return;
//     setActionError(null);

//     const specs = editSpecsText
//       .split(",")
//       .map((s) => s.trim())
//       .filter(Boolean);

//     updateMutation.mutate({
//       id: selectedProperty._id,
//       title: editTitle,
//       location: editLocation,
//       category: editCategory,
//       status: editStatus,
//       details: editDetails,
//       specs,
//       existingImages: editExistingImages,
//       newImages: editNewFiles,
//     });
//   }

//   function handleAddClient(e: FormEvent) {
//     e.preventDefault();
//     if (!newClientName.trim() || !newClientLocation.trim()) return;
//     setClients((prev) => [
//       ...prev,
//       {
//         id: String(Date.now()),
//         name: newClientName.trim(),
//         location: newClientLocation.trim(),
//         sector: newClientSector.trim() || "Industrial Engineering",
//       },
//     ]);
//     setNewClientName("");
//     setNewClientLocation("");
//     setNewClientSector("");
//   }

//   function handlePasswordSubmit(e: FormEvent) {
//     e.preventDefault();
//     setActionError(null);
//     setActionSuccess(null);

//     if (!currentPassword.trim()) {
//       setActionError("Enter your current password.");
//       return;
//     }
//     if (newPassword.length < 8) {
//       setActionError("New password must be at least 8 characters.");
//       return;
//     }
//     if (newPassword !== confirmPassword) {
//       setActionError("New password and confirmation do not match.");
//       return;
//     }

//     // Wire this to your backend auth password-change endpoint when ready
//     setCurrentPassword("");
//     setNewPassword("");
//     setConfirmPassword("");
//     setActionSuccess("Password updated.");
//   }

//   function handleSaveDefaults(e: FormEvent) {
//     e.preventDefault();
//     setActionError(null);
//     setCategory(defaultCategory);
//     setStatus(defaultStatus);
//     setActionSuccess("Workspace defaults saved.");
//   }

//   function handleSignOut() {
//     setAuthToken(null);
//     onLogout();
//   }

//   const combinedError =
//     actionError ||
//     (isError
//       ? error instanceof Error
//         ? error.message
//         : "Could not load properties."
//       : null);

//   const navItems: { id: NavTab; label: string; Icon: typeof Building2 }[] = [
//     { id: "properties", label: "Properties", Icon: Building2 },
//     { id: "clients", label: "Clients", Icon: Users },
//     { id: "settings", label: "Settings", Icon: Settings },
//   ];

//   return (
//     <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
//       {/* Fixed Mission-Blue Sidebar on Desktop */}
//       <aside className="w-full lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:h-screen bg-[#0939D6] text-white p-5 flex flex-col justify-between z-40 shadow-md">
//         <div className="space-y-8">
//           <div className="flex items-center justify-between lg:block border-b border-white/20 pb-5">
//             <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/15 text-white text-[10px] font-bold uppercase tracking-widest">
//               Admin
//             </span>
//             <h2 className="text-lg font-extrabold tracking-tight text-white mt-2">
//               CHICO Technical<span className="text-orange-400">.</span>
//             </h2>
//           </div>

//           <div className="space-y-2">
//             <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-blue-100">
//               Menu
//             </p>
//             <nav className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
//               {navItems.map(({ id, label, Icon }) => {
//                 const isActive = activeTab === id;
//                 return (
//                   <button
//                     key={id}
//                     type="button"
//                     onClick={() => {
//                       setActiveTab(id);
//                       setSelectedPropertyId(null);
//                     }}
//                     className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
//                       isActive
//                         ? "bg-white text-orange-500 shadow-sm"
//                         : "text-white/95 hover:bg-white/15 hover:text-white"
//                     }`}
//                   >
//                     <Icon
//                       className={`w-4 h-4 shrink-0 ${
//                         isActive ? "text-orange-500" : "text-white"
//                       }`}
//                     />
//                     <span>{label}</span>
//                   </button>
//                 );
//               })}
//             </nav>
//           </div>
//         </div>

//         <button
//           type="button"
//           onClick={handleSignOut}
//           className="mt-6 lg:mt-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-[#0834C4] hover:bg-white hover:text-orange-500 text-xs font-bold text-white transition cursor-pointer"
//         >
//           <LogOut className="w-4 h-4" />
//           <span>Sign Out</span>
//         </button>
//       </aside>

//       {/* Main Content Area Offset for Fixed Sidebar */}
//       <div className="lg:pl-64 min-h-screen flex flex-col">
//         {/* Sticky Top Header */}
//         <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 px-5 sm:px-8 py-3.5 shadow-2xs">
//           <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
//             <div className="flex items-center gap-3 flex-1 max-w-md">
//               <div className="relative flex-1">
//                 <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
//                 <input
//                   type="text"
//                   value={searchQuery}
//                   onChange={(e) => setSearchQuery(e.target.value)}
//                   placeholder="Search..."
//                   className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 border border-slate-200/80 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0939D6] transition"
//                 />
//                 {searchQuery && (
//                   <button
//                     type="button"
//                     onClick={() => setSearchQuery("")}
//                     className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
//                     aria-label="Clear search"
//                   >
//                     <X className="w-3.5 h-3.5" />
//                   </button>
//                 )}
//               </div>
//             </div>

//             <div className="flex items-center justify-between md:justify-end gap-3">
//               <div className="flex items-center gap-2">
//                 <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-bold capitalize">
//                   {selectedProperty ? "Property Detail" : activeTab}
//                 </span>
//                 <span className="hidden sm:inline-block text-xs font-semibold text-slate-500">
//                   CHICO Technical Works
//                 </span>
//               </div>

//               {activeTab === "properties" && !selectedProperty && (
//                 <div className="flex items-center gap-2">
//                   <button
//                     type="button"
//                     onClick={() => refetch()}
//                     disabled={isFetching}
//                     className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
//                     aria-label="Refresh properties"
//                   >
//                     <RefreshCw
//                       className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
//                     />
//                   </button>
//                   <button
//                     type="button"
//                     onClick={openCreateModalWithDefaults}
//                     className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
//                   >
//                     <Plus className="w-4 h-4" />
//                     <span>Add Property</span>
//                   </button>
//                 </div>
//               )}
//             </div>
//           </div>
//         </header>

//         <main className="flex-1 px-5 sm:px-8 py-6 space-y-6">
//           <div className="flex items-center justify-between">
//             <div>
//               <h1 className="text-xl sm:text-2xl font-bold text-slate-900 capitalize">
//                 {selectedProperty ? selectedProperty.title : activeTab}
//               </h1>
//               <p className="text-xs text-slate-500 mt-0.5">
//                 {activeTab === "properties" && !selectedProperty
//                   ? `${filteredProperties.length} ${
//                       filteredProperties.length === 1 ? "property" : "properties"
//                     } available`
//                   : activeTab === "clients"
//                   ? `${filteredClients.length} active clients`
//                   : "Account security, workspace defaults, and API configuration"}
//               </p>
//             </div>
//           </div>

//           {combinedError && (
//             <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
//               {combinedError}
//             </div>
//           )}

//           {actionSuccess && (
//             <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs font-semibold text-[#0939D6] flex items-center justify-between">
//               <span>{actionSuccess}</span>
//               <button
//                 type="button"
//                 onClick={() => setActionSuccess(null)}
//                 className="text-[#0939D6] hover:text-[#0834C4] cursor-pointer"
//               >
//                 <X className="w-4 h-4" />
//               </button>
//             </div>
//           )}

//           {/* PROPERTIES TAB */}
//           {activeTab === "properties" && (
//             <>
//               {selectedProperty ? (
//                 <div className="space-y-5">
//                   <div className="flex flex-wrap items-center justify-between gap-3">
//                     <button
//                       type="button"
//                       onClick={() => {
//                         setSelectedPropertyId(null);
//                         setIsEditing(false);
//                       }}
//                       className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
//                     >
//                       <ArrowLeft className="w-4 h-4" />
//                       <span>Back</span>
//                     </button>

//                     <div className="flex items-center gap-2">
//                       {!isEditing && (
//                         <button
//                           type="button"
//                           onClick={startEditingCurrent}
//                           className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-semibold cursor-pointer"
//                         >
//                           <Pencil className="w-3.5 h-3.5" />
//                           <span>Edit</span>
//                         </button>
//                       )}

//                       <button
//                         type="button"
//                         disabled={deleteMutation.isPending}
//                         onClick={() => deleteMutation.mutate(selectedProperty._id)}
//                         className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
//                       >
//                         <Trash2 className="w-3.5 h-3.5" />
//                         <span>
//                           {deleteMutation.isPending ? "Deleting..." : "Delete"}
//                         </span>
//                       </button>
//                     </div>
//                   </div>

//                   {/* Multi-Angle Gallery Viewer */}
//                   <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
//                     <div className="flex flex-wrap items-center justify-between gap-2">
//                       <span className="text-xs font-semibold text-slate-700">
//                         Angles ({selectedProperty.images.length}) ·{" "}
//                         <span className="font-mono text-[#0939D6]">
//                           {selectedProperty._id}
//                         </span>
//                       </span>
//                       {selectedProperty.images.length > 0 && (
//                         <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0939D6] text-[11px] font-semibold">
//                           {ANGLE_HINTS[activeAngleIdx] ||
//                             `Angle ${activeAngleIdx + 1}`}
//                         </span>
//                       )}
//                     </div>

//                     {selectedProperty.images.length > 0 ? (
//                       <>
//                         <div className="relative h-64 sm:h-96 w-full rounded-xl overflow-hidden bg-slate-900">
//                           <img
//                             src={
//                               selectedProperty.images[activeAngleIdx] ||
//                               selectedProperty.images[0]
//                             }
//                             alt={`${selectedProperty.title} - ${
//                               ANGLE_HINTS[activeAngleIdx] ||
//                               `Angle ${activeAngleIdx + 1}`
//                             }`}
//                             className="w-full h-full object-cover"
//                           />
//                         </div>

//                         {selectedProperty.images.length > 1 && (
//                           <div className="flex gap-2.5 overflow-x-auto pb-1">
//                             {selectedProperty.images.map((imgUrl, idx) => (
//                               <button
//                                 key={`${imgUrl}-${idx}`}
//                                 type="button"
//                                 onClick={() => setActiveAngleIdx(idx)}
//                                 className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
//                                   activeAngleIdx === idx
//                                     ? "border-orange-500 ring-2 ring-orange-500/20"
//                                     : "border-slate-200 opacity-75 hover:opacity-100"
//                                 }`}
//                               >
//                                 <img
//                                   src={imgUrl}
//                                   alt={`${selectedProperty.title} view ${idx + 1}`}
//                                   className="w-full h-full object-cover"
//                                 />
//                               </button>
//                             ))}
//                           </div>
//                         )}
//                       </>
//                     ) : (
//                       <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-400">
//                         No images attached
//                       </div>
//                     )}
//                   </div>

//                   {!isEditing ? (
//                     <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs">
//                       <div className="flex flex-wrap items-center gap-2">
//                         <span className="px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-[#0939D6] text-[11px] font-semibold">
//                           {selectedProperty.category}
//                         </span>
//                         <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-semibold">
//                           {selectedProperty.status}
//                         </span>
//                       </div>

//                       <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
//                         {selectedProperty.title}
//                       </h2>

//                       <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
//                         <MapPin className="w-4 h-4 text-[#0939D6]" />
//                         {selectedProperty.location}
//                       </p>

//                       {selectedProperty.specs && selectedProperty.specs.length > 0 && (
//                         <ul className="flex flex-wrap gap-2 pt-1">
//                           {selectedProperty.specs.map((spec, idx) => (
//                             <li
//                               key={`${spec}-${idx}`}
//                               className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
//                             >
//                               {spec}
//                             </li>
//                           ))}
//                         </ul>
//                       )}

//                       <p className="text-sm text-slate-600 leading-relaxed pt-1">
//                         {selectedProperty.details}
//                       </p>
//                     </div>
//                   ) : (
//                     <form
//                       onSubmit={handleUpdateSubmit}
//                       className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
//                     >
//                       <div className="flex items-center justify-between">
//                         <h3 className="text-base font-bold text-slate-900">
//                           Edit Property
//                         </h3>
//                         <button
//                           type="button"
//                           onClick={cancelEditingCurrent}
//                           className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
//                         >
//                           Cancel
//                         </button>
//                       </div>

//                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                         <div className="space-y-1">
//                           <label className="text-xs font-semibold text-slate-600">
//                             Title
//                           </label>
//                           <input
//                             type="text"
//                             required
//                             value={editTitle}
//                             onChange={(e) => setEditTitle(e.target.value)}
//                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                           />
//                         </div>

//                         <div className="space-y-1">
//                           <label className="text-xs font-semibold text-slate-600">
//                             Location
//                           </label>
//                           <input
//                             type="text"
//                             required
//                             value={editLocation}
//                             onChange={(e) => setEditLocation(e.target.value)}
//                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                           />
//                         </div>
//                       </div>

//                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                         <div className="space-y-1">
//                           <label className="text-xs font-semibold text-slate-600">
//                             Category
//                           </label>
//                           <input
//                             type="text"
//                             required
//                             value={editCategory}
//                             onChange={(e) => setEditCategory(e.target.value)}
//                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                           />
//                         </div>

//                         <div className="space-y-1">
//                           <label className="text-xs font-semibold text-slate-600">
//                             Status
//                           </label>
//                           <input
//                             type="text"
//                             required
//                             value={editStatus}
//                             onChange={(e) => setEditStatus(e.target.value)}
//                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                           />
//                         </div>
//                       </div>

//                       <div className="space-y-1">
//                         <label className="text-xs font-semibold text-slate-600">
//                           Specs (comma-separated)
//                         </label>
//                         <input
//                           type="text"
//                           value={editSpecsText}
//                           onChange={(e) => setEditSpecsText(e.target.value)}
//                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                         />
//                       </div>

//                       <div className="space-y-1">
//                         <label className="text-xs font-semibold text-slate-600">
//                           Details
//                         </label>
//                         <textarea
//                           rows={4}
//                           required
//                           value={editDetails}
//                           onChange={(e) => setEditDetails(e.target.value)}
//                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                         />
//                       </div>

//                       {editExistingImages.length > 0 && (
//                         <div className="space-y-1.5">
//                           <label className="text-xs font-semibold text-slate-600">
//                             Current Images ({editExistingImages.length})
//                           </label>
//                           <ul className="flex flex-wrap gap-2">
//                             {editExistingImages.map((url, idx) => (
//                               <li
//                                 key={`${url}-${idx}`}
//                                 className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700"
//                               >
//                                 <span>Angle {idx + 1}</span>
//                                 <button
//                                   type="button"
//                                   onClick={() =>
//                                     setEditExistingImages((prev) =>
//                                       prev.filter((_, i) => i !== idx)
//                                     )
//                                   }
//                                   className="text-red-500 hover:text-red-700 cursor-pointer"
//                                   aria-label={`Remove angle ${idx + 1}`}
//                                 >
//                                   <X className="w-3.5 h-3.5" />
//                                 </button>
//                               </li>
//                             ))}
//                           </ul>
//                         </div>
//                       )}

//                       <div className="space-y-1.5">
//                         <label className="text-xs font-semibold text-slate-600">
//                           Add More Angle Images
//                         </label>
//                         <input
//                           type="file"
//                           accept="image/*"
//                           multiple
//                           onChange={(e) =>
//                             setEditNewFiles(Array.from(e.target.files || []))
//                           }
//                           className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#0939D6] file:text-white file:font-semibold hover:file:bg-[#0834C4] cursor-pointer"
//                         />
//                       </div>

//                       <div className="pt-2 flex items-center justify-end gap-3">
//                         <button
//                           type="button"
//                           onClick={cancelEditingCurrent}
//                           className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
//                         >
//                           Cancel
//                         </button>

//                         <button
//                           type="submit"
//                           disabled={updateMutation.isPending}
//                           className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
//                         >
//                           <Check className="w-4 h-4" />
//                           <span>
//                             {updateMutation.isPending
//                               ? "Saving..."
//                               : "Save Changes"}
//                           </span>
//                         </button>
//                       </div>
//                     </form>
//                   )}
//                 </div>
//               ) : isPending ? (
//                 <div className="bg-white rounded-2xl border border-slate-200/90 p-14 flex flex-col items-center justify-center gap-3">
//                   <Loader2 className="w-7 h-7 text-[#0939D6] animate-spin" />
//                   <p className="text-xs font-medium text-slate-500">
//                     Loading properties...
//                   </p>
//                 </div>
//               ) : filteredProperties.length === 0 ? (
//                 <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
//                   <p className="text-sm font-medium text-slate-600">
//                     {searchQuery
//                       ? `No properties matching "${searchQuery}".`
//                       : "No properties yet."}
//                   </p>
//                   {searchQuery ? (
//                     <button
//                       type="button"
//                       onClick={() => setSearchQuery("")}
//                       className="px-4 py-2 rounded-xl bg-blue-50 text-[#0939D6] text-xs font-semibold cursor-pointer"
//                     >
//                       Clear Search
//                     </button>
//                   ) : (
//                     <button
//                       type="button"
//                       onClick={openCreateModalWithDefaults}
//                       className="px-4 py-2 rounded-xl bg-[#0939D6] text-white text-xs font-semibold cursor-pointer"
//                     >
//                       Add Property
//                     </button>
//                   )}
//                 </div>
//               ) : (
//                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
//                   {filteredProperties.map((item) => {
//                     const cover = item.images?.[0];
//                     const angleCount = item.images?.length || 0;
//                     const isDeletingThis =
//                       deleteMutation.isPending &&
//                       deleteMutation.variables === item._id;

//                     return (
//                       <article
//                         key={item._id}
//                         onClick={() => openPropertyDetail(item)}
//                         role="button"
//                         tabIndex={0}
//                         onKeyDown={(e) => {
//                           if (e.key === "Enter" || e.key === " ") {
//                             e.preventDefault();
//                             openPropertyDetail(item);
//                           }
//                         }}
//                         className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between hover:border-[#0939D6]/60 shadow-2xs transition cursor-pointer"
//                       >
//                         <div>
//                           <div className="relative h-44 w-full bg-slate-900">
//                             {cover ? (
//                               <img
//                                 src={cover}
//                                 alt={item.title}
//                                 className="w-full h-full object-cover"
//                               />
//                             ) : (
//                               <div className="w-full h-full flex items-center justify-center text-xs font-medium text-slate-400">
//                                 No Image
//                               </div>
//                             )}

//                             <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-[#0939D6] text-[11px] font-semibold shadow-2xs">
//                               {item.category || "Fabrication"}
//                             </span>

//                             {showAngleBadges && (
//                               <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[11px] font-semibold flex items-center gap-1 shadow-2xs">
//                                 <Layers className="w-3 h-3 text-orange-500" />
//                                 {angleCount}{" "}
//                                 {angleCount === 1 ? "Angle" : "Angles"}
//                               </span>
//                             )}
//                           </div>

//                           <div className="p-4 space-y-2">
//                             <h3 className="text-base font-bold text-slate-900">
//                               {item.title}
//                             </h3>
//                             <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
//                               <MapPin className="w-3.5 h-3.5 text-[#0939D6] shrink-0" />
//                               {item.location}
//                             </p>
//                             <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
//                               {item.details}
//                             </p>
//                           </div>
//                         </div>

//                         <div
//                           className="px-4 py-3 border-t border-slate-100 flex items-center justify-between"
//                           onClick={(e) => e.stopPropagation()}
//                         >
//                           <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[11px] font-semibold">
//                             {item.status || "Completed"}
//                           </span>

//                           <button
//                             type="button"
//                             disabled={isDeletingThis}
//                             onClick={() => deleteMutation.mutate(item._id)}
//                             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
//                           >
//                             <Trash2 className="w-3.5 h-3.5" />
//                             <span>
//                               {isDeletingThis ? "Deleting..." : "Delete"}
//                             </span>
//                           </button>
//                         </div>
//                       </article>
//                     );
//                   })}
//                 </div>
//               )}
//             </>
//           )}

//           {/* CLIENTS TAB */}
//           {activeTab === "clients" && (
//             <div className="space-y-5">
//               <form
//                 onSubmit={handleAddClient}
//                 className="bg-white rounded-2xl border border-slate-200/90 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-2xs"
//               >
//                 <input
//                   type="text"
//                   required
//                   value={newClientName}
//                   onChange={(e) => setNewClientName(e.target.value)}
//                   placeholder="Client Name"
//                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                 />
//                 <input
//                   type="text"
//                   required
//                   value={newClientLocation}
//                   onChange={(e) => setNewClientLocation(e.target.value)}
//                   placeholder="Location (e.g. Apapa, Lagos)"
//                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                 />
//                 <input
//                   type="text"
//                   value={newClientSector}
//                   onChange={(e) => setNewClientSector(e.target.value)}
//                   placeholder="Sector (optional)"
//                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                 />
//                 <button
//                   type="submit"
//                   className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
//                 >
//                   Add Client
//                 </button>
//               </form>

//               <ul className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 shadow-2xs">
//                 {filteredClients.map((client) => (
//                   <li
//                     key={client.id}
//                     className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
//                   >
//                     <div className="space-y-1">
//                       <h3 className="text-sm font-bold text-slate-900">
//                         {client.name}
//                       </h3>
//                       <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
//                         <span>{client.location}</span>
//                         <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#0939D6] text-[11px] font-medium">
//                           {client.sector}
//                         </span>
//                       </div>
//                     </div>

//                     <button
//                       type="button"
//                       onClick={() =>
//                         setClients((prev) =>
//                           prev.filter((c) => c.id !== client.id)
//                         )
//                       }
//                       className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition self-end sm:self-center cursor-pointer"
//                       aria-label={`Remove ${client.name}`}
//                     >
//                       <Trash2 className="w-4 h-4" />
//                     </button>
//                   </li>
//                 ))}
//               </ul>
//             </div>
//           )}

//           {/* SETTINGS TAB */}
//           {activeTab === "settings" && (
//             <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-5xl">
//               {/* Change Password */}
//               <form
//                 onSubmit={handlePasswordSubmit}
//                 className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
//               >
//                 <div className="flex items-center gap-2.5">
//                   <div className="p-2 rounded-xl bg-blue-50 text-[#0939D6]">
//                     <KeyRound className="w-4 h-4" />
//                   </div>
//                   <div>
//                     <h3 className="text-base font-bold text-slate-900">
//                       Change Password
//                     </h3>
//                     <p className="text-xs text-slate-500">
//                       Update your admin account credentials
//                     </p>
//                   </div>
//                 </div>

//                 <div className="space-y-1">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Current Password
//                   </label>
//                   <input
//                     type="password"
//                     value={currentPassword}
//                     onChange={(e) => setCurrentPassword(e.target.value)}
//                     placeholder="Enter current password"
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                   />
//                 </div>

//                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                   <div className="space-y-1">
//                     <label className="text-xs font-semibold text-slate-600">
//                       New Password
//                     </label>
//                     <input
//                       type="password"
//                       value={newPassword}
//                       onChange={(e) => setNewPassword(e.target.value)}
//                       placeholder="At least 8 characters"
//                       className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                     />
//                   </div>

//                   <div className="space-y-1">
//                     <label className="text-xs font-semibold text-slate-600">
//                       Confirm New Password
//                     </label>
//                     <input
//                       type="password"
//                       value={confirmPassword}
//                       onChange={(e) => setConfirmPassword(e.target.value)}
//                       placeholder="Repeat new password"
//                       className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                     />
//                   </div>
//                 </div>

//                 <div className="pt-1 flex justify-end">
//                   <button
//                     type="submit"
//                     className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
//                   >
//                     Update Password
//                   </button>
//                 </div>
//               </form>

//               {/* Workspace Defaults */}
//               <form
//                 onSubmit={handleSaveDefaults}
//                 className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
//               >
//                 <div className="flex items-center gap-2.5">
//                   <div className="p-2 rounded-xl bg-orange-50 text-orange-600">
//                     <SlidersHorizontal className="w-4 h-4" />
//                   </div>
//                   <div>
//                     <h3 className="text-base font-bold text-slate-900">
//                       Workspace Defaults
//                     </h3>
//                     <p className="text-xs text-slate-500">
//                       Default values for new property entries and cards
//                     </p>
//                   </div>
//                 </div>

//                 <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                   <div className="space-y-1">
//                     <label className="text-xs font-semibold text-slate-600">
//                       Default Category
//                     </label>
//                     <input
//                       type="text"
//                       value={defaultCategory}
//                       onChange={(e) => setDefaultCategory(e.target.value)}
//                       className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                     />
//                   </div>

//                   <div className="space-y-1">
//                     <label className="text-xs font-semibold text-slate-600">
//                       Default Status
//                     </label>
//                     <input
//                       type="text"
//                       value={defaultStatus}
//                       onChange={(e) => setDefaultStatus(e.target.value)}
//                       className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                     />
//                   </div>
//                 </div>

//                 <label className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 border border-slate-200/80 cursor-pointer">
//                   <div>
//                     <p className="text-xs font-semibold text-slate-800">
//                       Show Angle Count Badges
//                     </p>
//                     <p className="text-[11px] text-slate-500">
//                       Display angle count pill on property cards
//                     </p>
//                   </div>
//                   <input
//                     type="checkbox"
//                     checked={showAngleBadges}
//                     onChange={(e) => setShowAngleBadges(e.target.checked)}
//                     className="h-4 w-4 accent-[#0939D6] cursor-pointer"
//                   />
//                 </label>

//                 <div className="pt-1 flex justify-end">
//                   <button
//                     type="submit"
//                     className="px-4 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] text-white text-xs font-bold transition cursor-pointer"
//                   >
//                     Save Defaults
//                   </button>
//                 </div>
//               </form>

//               {/* API & Subdomain Configuration */}
//               <div className="xl:col-span-2 bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs">
//                 <div className="flex items-center gap-2.5">
//                   <div className="p-2 rounded-xl bg-blue-50 text-[#0939D6]">
//                     <Globe className="w-4 h-4" />
//                   </div>
//                   <div>
//                     <h3 className="text-base font-bold text-slate-900">
//                       API & Subdomain Configuration
//                     </h3>
//                     <p className="text-xs text-slate-500">
//                       Subdomain:{" "}
//                       <span className="font-semibold text-[#0939D6]">
//                         admin.chicotechnicalworks.com
//                       </span>
//                     </p>
//                   </div>
//                 </div>

//                 <div className="space-y-1.5">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Backend API URL
//                   </label>
//                   <input
//                     type="text"
//                     readOnly
//                     value={apiUrlDisplay}
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
//                   />
//                 </div>

//                 <div className="space-y-1.5">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Supported Image Angles
//                   </label>
//                   <ul className="flex flex-wrap gap-2">
//                     {ANGLE_HINTS.map((label, idx) => (
//                       <li
//                         key={label}
//                         className="px-3 py-1 rounded-full bg-blue-50 text-[#0939D6] text-xs font-medium"
//                       >
//                         {idx + 1}. {label}
//                       </li>
//                     ))}
//                   </ul>
//                 </div>
//               </div>
//             </div>
//           )}
//         </main>
//       </div>

//       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
//       {showCreateModal && (
//         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
//           <div
//             className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
//             onClick={() => setShowCreateModal(false)}
//           />
//           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xl">
//             <div className="flex items-center justify-between">
//               <h2 className="text-lg font-bold text-slate-900">
//                 Add Property
//               </h2>
//               <button
//                 type="button"
//                 onClick={() => setShowCreateModal(false)}
//                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
//               >
//                 <X className="w-4 h-4" />
//               </button>
//             </div>

//             <form onSubmit={handleCreateSubmit} className="space-y-4">
//               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                 <div className="space-y-1">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Title
//                   </label>
//                   <input
//                     type="text"
//                     required
//                     value={title}
//                     onChange={(e) => setTitle(e.target.value)}
//                     placeholder="Steel Platform Installation"
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                   />
//                 </div>

//                 <div className="space-y-1">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Location
//                   </label>
//                   <input
//                     type="text"
//                     required
//                     value={location}
//                     onChange={(e) => setLocation(e.target.value)}
//                     placeholder="Apapa, Lagos"
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                   />
//                 </div>
//               </div>

//               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
//                 <div className="space-y-1">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Category
//                   </label>
//                   <input
//                     type="text"
//                     required
//                     value={category}
//                     onChange={(e) => setCategory(e.target.value)}
//                     placeholder="Fabrication"
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                   />
//                 </div>

//                 <div className="space-y-1">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Status
//                   </label>
//                   <input
//                     type="text"
//                     required
//                     value={status}
//                     onChange={(e) => setStatus(e.target.value)}
//                     placeholder="Completed"
//                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                   />
//                 </div>
//               </div>

//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">
//                   Specs (comma-separated)
//                 </label>
//                 <input
//                   type="text"
//                   value={specsText}
//                   onChange={(e) => setSpecsText(e.target.value)}
//                   placeholder="Steel, Welding, HSSE"
//                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                 />
//               </div>

//               <div className="space-y-1">
//                 <label className="text-xs font-semibold text-slate-600">
//                   Details
//                 </label>
//                 <textarea
//                   rows={3}
//                   required
//                   value={details}
//                   onChange={(e) => setDetails(e.target.value)}
//                   placeholder="Project scope and site overview..."
//                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-[#0939D6]"
//                 />
//               </div>

//               <div className="space-y-1.5">
//                 <label className="text-xs font-semibold text-slate-600">
//                   Project Images (Front, Side, Back, Top angles)
//                 </label>
//                 <input
//                   type="file"
//                   accept="image/*"
//                   multiple
//                   onChange={(e) =>
//                     setSelectedFiles(Array.from(e.target.files || []))
//                   }
//                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-[#0939D6] file:text-white file:font-semibold hover:file:bg-[#0834C4] cursor-pointer"
//                 />
//                 {selectedFiles.length > 0 && (
//                   <p className="text-xs font-medium text-[#0939D6]">
//                     {selectedFiles.length} file(s) selected:{" "}
//                     {selectedFiles.map((f) => f.name).join(", ")}
//                   </p>
//                 )}
//               </div>

//               <div className="pt-2 flex justify-end gap-3">
//                 <button
//                   type="button"
//                   onClick={() => setShowCreateModal(false)}
//                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   type="submit"
//                   disabled={createMutation.isPending}
//                   className="px-5 py-2.5 rounded-xl bg-[#0939D6] hover:bg-[#0834C4] disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
//                 >
//                   {createMutation.isPending ? "Uploading..." : "Save Property"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

// // import { useEffect, useMemo, useState, type FormEvent } from "react";
// // import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// // import {
// //   Building2,
// //   Users,
// //   Settings,
// //   Plus,
// //   Trash2,
// //   LogOut,
// //   MapPin,
// //   Layers,
// //   Loader2,
// //   X,
// //   RefreshCw,
// //   ArrowLeft,
// //   Pencil,
// //   Check,
// //   Search,
// // } from "lucide-react";
// // import {
// //   createProperty,
// //   deleteProperty,
// //   fetchProperties,
// //   getApiBaseUrl,
// //   setAuthToken,
// //   updateProperty,
// //   type ClientRecord,
// //   type PropertyRecord,
// // } from "../lib/adminApi";

// // type NavTab = "properties" | "clients" | "settings";

// // const ANGLE_HINTS = [
// //   "Front View",
// //   "Side View",
// //   "Back View",
// //   "Top View",
// //   "Detail View",
// // ];

// // const INITIAL_CLIENTS: ClientRecord[] = [
// //   {
// //     id: "1",
// //     name: "Crown Flour Mills",
// //     location: "Apapa, Lagos",
// //     sector: "Milling & Food Processing",
// //   },
// //   {
// //     id: "2",
// //     name: "Bajaj Steel",
// //     location: "Ghana",
// //     sector: "Steel & Industrial Fabrication",
// //   },
// //   {
// //     id: "3",
// //     name: "BUA Flour Mills",
// //     location: "Apapa, Lagos",
// //     sector: "Milling & Industrial Systems",
// //   },
// //   {
// //     id: "4",
// //     name: "Olam Agri",
// //     location: "Ghana",
// //     sector: "Agri-Industrial Operations",
// //   },
// // ];

// // interface AdminDashboardProps {
// //   onLogout: () => void;
// // }

// // export function AdminDashboard({ onLogout }: AdminDashboardProps) {
// //   const queryClient = useQueryClient();
// //   const [activeTab, setActiveTab] = useState<NavTab>("properties");
// //   const [searchQuery, setSearchQuery] = useState("");
// //   const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
// //     null
// //   );
// //   const [activeAngleIdx, setActiveAngleIdx] = useState(0);
// //   const [isEditing, setIsEditing] = useState(false);

// //   const [showCreateModal, setShowCreateModal] = useState(false);
// //   const [actionError, setActionError] = useState<string | null>(null);
// //   const [actionSuccess, setActionSuccess] = useState<string | null>(null);

// //   // Create form state
// //   const [title, setTitle] = useState("");
// //   const [location, setLocation] = useState("");
// //   const [category, setCategory] = useState("Fabrication");
// //   const [status, setStatus] = useState("Completed");
// //   const [specsText, setSpecsText] = useState("");
// //   const [details, setDetails] = useState("");
// //   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

// //   // Edit form state for selected property
// //   const [editTitle, setEditTitle] = useState("");
// //   const [editLocation, setEditLocation] = useState("");
// //   const [editCategory, setEditCategory] = useState("");
// //   const [editStatus, setEditStatus] = useState("");
// //   const [editSpecsText, setEditSpecsText] = useState("");
// //   const [editDetails, setEditDetails] = useState("");
// //   const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
// //   const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

// //   // Clients & settings state
// //   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
// //   const [newClientName, setNewClientName] = useState("");
// //   const [newClientLocation, setNewClientLocation] = useState("");
// //   const [newClientSector, setNewClientSector] = useState("");
// //   const apiUrlDisplay = getApiBaseUrl();

// //   const {
// //     data: properties = [],
// //     isPending,
// //     isFetching,
// //     isError,
// //     error,
// //     refetch,
// //   } = useQuery<PropertyRecord[]>({
// //     queryKey: ["projects"],
// //     queryFn: fetchProperties,
// //   });

// //   const filteredProperties = useMemo(() => {
// //     const q = searchQuery.trim().toLowerCase();
// //     if (!q) return properties;
// //     return properties.filter(
// //       (item) =>
// //         item.title.toLowerCase().includes(q) ||
// //         item.location.toLowerCase().includes(q) ||
// //         item.category.toLowerCase().includes(q) ||
// //         item.status.toLowerCase().includes(q)
// //     );
// //   }, [properties, searchQuery]);

// //   const filteredClients = useMemo(() => {
// //     const q = searchQuery.trim().toLowerCase();
// //     if (!q) return clients;
// //     return clients.filter(
// //       (c) =>
// //         c.name.toLowerCase().includes(q) ||
// //         c.location.toLowerCase().includes(q) ||
// //         c.sector.toLowerCase().includes(q)
// //     );
// //   }, [clients, searchQuery]);

// //   const selectedProperty =
// //     properties.find((p) => p._id === selectedPropertyId) || null;

// //   useEffect(() => {
// //     if (selectedPropertyId) {
// //       window.location.hash = `property-${selectedPropertyId}`;
// //     } else if (window.location.hash.startsWith("#property-")) {
// //       window.history.replaceState(
// //         null,
// //         "",
// //         window.location.pathname + window.location.search
// //       );
// //     }
// //   }, [selectedPropertyId]);

// //   function openPropertyDetail(item: PropertyRecord) {
// //     setActionError(null);
// //     setActionSuccess(null);
// //     setSelectedPropertyId(item._id);
// //     setActiveAngleIdx(0);
// //     setIsEditing(false);
// //     setEditTitle(item.title);
// //     setEditLocation(item.location);
// //     setEditCategory(item.category);
// //     setEditStatus(item.status);
// //     setEditSpecsText((item.specs || []).join(", "));
// //     setEditDetails(item.details);
// //     setEditExistingImages(item.images || []);
// //     setEditNewFiles([]);
// //   }

// //   function startEditingCurrent() {
// //     if (!selectedProperty) return;
// //     setActionError(null);
// //     setEditTitle(selectedProperty.title);
// //     setEditLocation(selectedProperty.location);
// //     setEditCategory(selectedProperty.category);
// //     setEditStatus(selectedProperty.status);
// //     setEditSpecsText((selectedProperty.specs || []).join(", "));
// //     setEditDetails(selectedProperty.details);
// //     setEditExistingImages(selectedProperty.images || []);
// //     setEditNewFiles([]);
// //     setIsEditing(true);
// //   }

// //   function cancelEditingCurrent() {
// //     setIsEditing(false);
// //     setEditNewFiles([]);
// //     setActionError(null);
// //   }

// //   const createMutation = useMutation({
// //     mutationFn: createProperty,
// //     onSuccess: async () => {
// //       setActionError(null);
// //       setActionSuccess("Property added.");
// //       setTitle("");
// //       setLocation("");
// //       setCategory("Fabrication");
// //       setStatus("Completed");
// //       setSpecsText("");
// //       setDetails("");
// //       setSelectedFiles([]);
// //       setShowCreateModal(false);
// //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// //     },
// //     onError: (err: unknown) => {
// //       setActionError(
// //         err instanceof Error ? err.message : "Error creating property."
// //       );
// //     },
// //   });

// //   const updateMutation = useMutation({
// //     mutationFn: updateProperty,
// //     onSuccess: async () => {
// //       setActionError(null);
// //       setActionSuccess("Changes saved.");
// //       setIsEditing(false);
// //       setEditNewFiles([]);
// //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// //     },
// //     onError: (err: unknown) => {
// //       setActionError(
// //         err instanceof Error ? err.message : "Failed to save changes."
// //       );
// //     },
// //   });

// //   const deleteMutation = useMutation({
// //     mutationFn: deleteProperty,
// //     onSuccess: async (_data, deletedId) => {
// //       setActionError(null);
// //       setActionSuccess("Property deleted.");
// //       if (selectedPropertyId === deletedId) {
// //         setSelectedPropertyId(null);
// //       }
// //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// //     },
// //     onError: (err: unknown) => {
// //       setActionError(
// //         err instanceof Error ? err.message : "Failed to delete property."
// //       );
// //     },
// //   });

// //   function handleCreateSubmit(e: FormEvent) {
// //     e.preventDefault();
// //     setActionError(null);
// //     const specs = specsText
// //       .split(",")
// //       .map((s) => s.trim())
// //       .filter(Boolean);

// //     createMutation.mutate({
// //       title,
// //       location,
// //       category,
// //       status,
// //       details,
// //       specs,
// //       images: selectedFiles,
// //     });
// //   }

// //   function handleUpdateSubmit(e: FormEvent) {
// //     e.preventDefault();
// //     if (!selectedProperty) return;
// //     setActionError(null);

// //     const specs = editSpecsText
// //       .split(",")
// //       .map((s) => s.trim())
// //       .filter(Boolean);

// //     updateMutation.mutate({
// //       id: selectedProperty._id,
// //       title: editTitle,
// //       location: editLocation,
// //       category: editCategory,
// //       status: editStatus,
// //       details: editDetails,
// //       specs,
// //       existingImages: editExistingImages,
// //       newImages: editNewFiles,
// //     });
// //   }

// //   function handleAddClient(e: FormEvent) {
// //     e.preventDefault();
// //     if (!newClientName.trim() || !newClientLocation.trim()) return;
// //     setClients((prev) => [
// //       ...prev,
// //       {
// //         id: String(Date.now()),
// //         name: newClientName.trim(),
// //         location: newClientLocation.trim(),
// //         sector: newClientSector.trim() || "Industrial Engineering",
// //       },
// //     ]);
// //     setNewClientName("");
// //     setNewClientLocation("");
// //     setNewClientSector("");
// //   }

// //   function handleSignOut() {
// //     setAuthToken(null);
// //     onLogout();
// //   }

// //   const combinedError =
// //     actionError ||
// //     (isError
// //       ? error instanceof Error
// //         ? error.message
// //         : "Could not load properties."
// //       : null);

// //   const navItems: { id: NavTab; label: string; Icon: typeof Building2 }[] = [
// //     { id: "properties", label: "Properties", Icon: Building2 },
// //     { id: "clients", label: "Clients", Icon: Users },
// //     { id: "settings", label: "Settings", Icon: Settings },
// //   ];

// //   return (
// //     <div className="min-h-screen bg-[#F4F7FB] text-slate-900">
// //       {/* Fixed Sky-Blue Sidebar on Desktop */}
// //       <aside className="w-full lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:h-screen bg-sky-500 text-white p-5 flex flex-col justify-between z-40 shadow-md">
// //         <div className="space-y-8">
// //           <div className="flex items-center justify-between lg:block border-b border-white/20 pb-5">
// //             <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/20 text-white text-[10px] font-bold uppercase tracking-widest">
// //               Admin
// //             </span>
// //             <h2 className="text-lg font-extrabold tracking-tight text-white mt-2">
// //               CHICO Technical<span className="text-orange-200">.</span>
// //             </h2>
// //           </div>

// //           <div className="space-y-2">
// //             <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-sky-100">
// //               Menu
// //             </p>
// //             <nav className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0">
// //               {navItems.map(({ id, label, Icon }) => {
// //                 const isActive = activeTab === id;
// //                 return (
// //                   <button
// //                     key={id}
// //                     type="button"
// //                     onClick={() => {
// //                       setActiveTab(id);
// //                       setSelectedPropertyId(null);
// //                     }}
// //                     className={`flex items-center gap-3 px-4 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
// //                       isActive
// //                         ? "bg-white text-orange-500 shadow-sm"
// //                         : "text-white/95 hover:bg-white/15 hover:text-white"
// //                     }`}
// //                   >
// //                     <Icon
// //                       className={`w-4 h-4 shrink-0 ${
// //                         isActive ? "text-orange-500" : "text-white"
// //                       }`}
// //                     />
// //                     <span>{label}</span>
// //                   </button>
// //                 );
// //               })}
// //             </nav>
// //           </div>
// //         </div>

// //         <button
// //           type="button"
// //           onClick={handleSignOut}
// //           className="mt-6 lg:mt-0 flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-sky-600/80 hover:bg-white hover:text-orange-500 text-xs font-bold text-white transition cursor-pointer"
// //         >
// //           <LogOut className="w-4 h-4" />
// //           <span>Sign Out</span>
// //         </button>
// //       </aside>

// //       {/* Main Content Area Offset for Fixed Sidebar */}
// //       <div className="lg:pl-64 min-h-screen flex flex-col">
// //         {/* Sticky Top Header */}
// //         <header className="sticky top-0 z-30 bg-white border-b border-slate-200/90 px-5 sm:px-8 py-3.5 shadow-2xs">
// //           <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
// //             <div className="flex items-center gap-3 flex-1 max-w-md">
// //               <div className="relative flex-1">
// //                 <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
// //                 <input
// //                   type="text"
// //                   value={searchQuery}
// //                   onChange={(e) => setSearchQuery(e.target.value)}
// //                   placeholder="Search..."
// //                   className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100 border border-slate-200/80 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-500 transition"
// //                 />
// //                 {searchQuery && (
// //                   <button
// //                     type="button"
// //                     onClick={() => setSearchQuery("")}
// //                     className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
// //                     aria-label="Clear search"
// //                   >
// //                     <X className="w-3.5 h-3.5" />
// //                   </button>
// //                 )}
// //               </div>
// //             </div>

// //             <div className="flex items-center justify-between md:justify-end gap-3">
// //               <div className="flex items-center gap-2">
// //                 <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-bold capitalize">
// //                   {selectedProperty ? "Property Detail" : activeTab}
// //                 </span>
// //                 <span className="hidden sm:inline-block text-xs font-semibold text-slate-500">
// //                   CHICO Technical Works
// //                 </span>
// //               </div>

// //               {activeTab === "properties" && !selectedProperty && (
// //                 <div className="flex items-center gap-2">
// //                   <button
// //                     type="button"
// //                     onClick={() => refetch()}
// //                     disabled={isFetching}
// //                     className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
// //                     aria-label="Refresh properties"
// //                   >
// //                     <RefreshCw
// //                       className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
// //                     />
// //                   </button>
// //                   <button
// //                     type="button"
// //                     onClick={() => {
// //                       setActionError(null);
// //                       setShowCreateModal(true);
// //                     }}
// //                     className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs transition cursor-pointer"
// //                   >
// //                     <Plus className="w-4 h-4" />
// //                     <span>Add Property</span>
// //                   </button>
// //                 </div>
// //               )}
// //             </div>
// //           </div>
// //         </header>

// //         <main className="flex-1 px-5 sm:px-8 py-6 space-y-6">
// //           <div className="flex items-center justify-between">
// //             <div>
// //               <h1 className="text-xl sm:text-2xl font-bold text-slate-900 capitalize">
// //                 {selectedProperty ? selectedProperty.title : activeTab}
// //               </h1>
// //               <p className="text-xs text-slate-500 mt-0.5">
// //                 {activeTab === "properties" && !selectedProperty
// //                   ? `${filteredProperties.length} ${
// //                       filteredProperties.length === 1 ? "property" : "properties"
// //                     } available`
// //                   : activeTab === "clients"
// //                   ? `${filteredClients.length} active clients`
// //                   : "Workspace & API settings"}
// //               </p>
// //             </div>
// //           </div>

// //           {combinedError && (
// //             <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
// //               {combinedError}
// //             </div>
// //           )}

// //           {actionSuccess && (
// //             <div className="p-3.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-semibold text-sky-800 flex items-center justify-between">
// //               <span>{actionSuccess}</span>
// //               <button
// //                 type="button"
// //                 onClick={() => setActionSuccess(null)}
// //                 className="text-sky-700 hover:text-sky-950 cursor-pointer"
// //               >
// //                 <X className="w-4 h-4" />
// //               </button>
// //             </div>
// //           )}

// //           {/* PROPERTIES TAB */}
// //           {activeTab === "properties" && (
// //             <>
// //               {selectedProperty ? (
// //                 <div className="space-y-5">
// //                   <div className="flex flex-wrap items-center justify-between gap-3">
// //                     <button
// //                       type="button"
// //                       onClick={() => {
// //                         setSelectedPropertyId(null);
// //                         setIsEditing(false);
// //                       }}
// //                       className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
// //                     >
// //                       <ArrowLeft className="w-4 h-4" />
// //                       <span>Back</span>
// //                     </button>

// //                     <div className="flex items-center gap-2">
// //                       {!isEditing && (
// //                         <button
// //                           type="button"
// //                           onClick={startEditingCurrent}
// //                           className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
// //                         >
// //                           <Pencil className="w-3.5 h-3.5" />
// //                           <span>Edit</span>
// //                         </button>
// //                       )}

// //                       <button
// //                         type="button"
// //                         disabled={deleteMutation.isPending}
// //                         onClick={() => deleteMutation.mutate(selectedProperty._id)}
// //                         className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
// //                       >
// //                         <Trash2 className="w-3.5 h-3.5" />
// //                         <span>
// //                           {deleteMutation.isPending ? "Deleting..." : "Delete"}
// //                         </span>
// //                       </button>
// //                     </div>
// //                   </div>

// //                   {/* Multi-Angle Gallery Viewer */}
// //                   <div className="bg-white rounded-2xl border border-slate-200/90 p-5 space-y-4 shadow-2xs">
// //                     <div className="flex flex-wrap items-center justify-between gap-2">
// //                       <span className="text-xs font-semibold text-slate-700">
// //                         Angles ({selectedProperty.images.length}) ·{" "}
// //                         <span className="font-mono text-sky-600">
// //                           {selectedProperty._id}
// //                         </span>
// //                       </span>
// //                       {selectedProperty.images.length > 0 && (
// //                         <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold">
// //                           {ANGLE_HINTS[activeAngleIdx] ||
// //                             `Angle ${activeAngleIdx + 1}`}
// //                         </span>
// //                       )}
// //                     </div>

// //                     {selectedProperty.images.length > 0 ? (
// //                       <>
// //                         <div className="relative h-64 sm:h-96 w-full rounded-xl overflow-hidden bg-slate-900">
// //                           <img
// //                             src={
// //                               selectedProperty.images[activeAngleIdx] ||
// //                               selectedProperty.images[0]
// //                             }
// //                             alt={`${selectedProperty.title} - ${
// //                               ANGLE_HINTS[activeAngleIdx] ||
// //                               `Angle ${activeAngleIdx + 1}`
// //                             }`}
// //                             className="w-full h-full object-cover"
// //                           />
// //                         </div>

// //                         {selectedProperty.images.length > 1 && (
// //                           <div className="flex gap-2.5 overflow-x-auto pb-1">
// //                             {selectedProperty.images.map((imgUrl, idx) => (
// //                               <button
// //                                 key={`${imgUrl}-${idx}`}
// //                                 type="button"
// //                                 onClick={() => setActiveAngleIdx(idx)}
// //                                 className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
// //                                   activeAngleIdx === idx
// //                                     ? "border-orange-500 ring-2 ring-orange-500/20"
// //                                     : "border-slate-200 opacity-75 hover:opacity-100"
// //                                 }`}
// //                               >
// //                                 <img
// //                                   src={imgUrl}
// //                                   alt={`${selectedProperty.title} view ${idx + 1}`}
// //                                   className="w-full h-full object-cover"
// //                                 />
// //                               </button>
// //                             ))}
// //                           </div>
// //                         )}
// //                       </>
// //                     ) : (
// //                       <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-400">
// //                         No images attached
// //                       </div>
// //                     )}
// //                   </div>

// //                   {/* Read View or Edit Form */}
// //                   {!isEditing ? (
// //                     <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs">
// //                       <div className="flex flex-wrap items-center gap-2">
// //                         <span className="px-3 py-1 rounded-full bg-sky-50 border border-sky-200 text-sky-700 text-[11px] font-semibold">
// //                           {selectedProperty.category}
// //                         </span>
// //                         <span className="px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-orange-600 text-[11px] font-semibold">
// //                           {selectedProperty.status}
// //                         </span>
// //                       </div>

// //                       <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
// //                         {selectedProperty.title}
// //                       </h2>

// //                       <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
// //                         <MapPin className="w-4 h-4 text-sky-500" />
// //                         {selectedProperty.location}
// //                       </p>

// //                       {selectedProperty.specs && selectedProperty.specs.length > 0 && (
// //                         <ul className="flex flex-wrap gap-2 pt-1">
// //                           {selectedProperty.specs.map((spec, idx) => (
// //                             <li
// //                               key={`${spec}-${idx}`}
// //                               className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-xs font-medium"
// //                             >
// //                               {spec}
// //                             </li>
// //                           ))}
// //                         </ul>
// //                       )}

// //                       <p className="text-sm text-slate-600 leading-relaxed pt-1">
// //                         {selectedProperty.details}
// //                       </p>
// //                     </div>
// //                   ) : (
// //                     <form
// //                       onSubmit={handleUpdateSubmit}
// //                       className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-4 shadow-2xs"
// //                     >
// //                       <div className="flex items-center justify-between">
// //                         <h3 className="text-base font-bold text-slate-900">
// //                           Edit Property
// //                         </h3>
// //                         <button
// //                           type="button"
// //                           onClick={cancelEditingCurrent}
// //                           className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
// //                         >
// //                           Cancel
// //                         </button>
// //                       </div>

// //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// //                         <div className="space-y-1">
// //                           <label className="text-xs font-semibold text-slate-600">
// //                             Title
// //                           </label>
// //                           <input
// //                             type="text"
// //                             required
// //                             value={editTitle}
// //                             onChange={(e) => setEditTitle(e.target.value)}
// //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                           />
// //                         </div>

// //                         <div className="space-y-1">
// //                           <label className="text-xs font-semibold text-slate-600">
// //                             Location
// //                           </label>
// //                           <input
// //                             type="text"
// //                             required
// //                             value={editLocation}
// //                             onChange={(e) => setEditLocation(e.target.value)}
// //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                           />
// //                         </div>
// //                       </div>

// //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// //                         <div className="space-y-1">
// //                           <label className="text-xs font-semibold text-slate-600">
// //                             Category
// //                           </label>
// //                           <input
// //                             type="text"
// //                             required
// //                             value={editCategory}
// //                             onChange={(e) => setEditCategory(e.target.value)}
// //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                           />
// //                         </div>

// //                         <div className="space-y-1">
// //                           <label className="text-xs font-semibold text-slate-600">
// //                             Status
// //                           </label>
// //                           <input
// //                             type="text"
// //                             required
// //                             value={editStatus}
// //                             onChange={(e) => setEditStatus(e.target.value)}
// //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                           />
// //                         </div>
// //                       </div>

// //                       <div className="space-y-1">
// //                         <label className="text-xs font-semibold text-slate-600">
// //                           Specs (comma-separated)
// //                         </label>
// //                         <input
// //                           type="text"
// //                           value={editSpecsText}
// //                           onChange={(e) => setEditSpecsText(e.target.value)}
// //                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                         />
// //                       </div>

// //                       <div className="space-y-1">
// //                         <label className="text-xs font-semibold text-slate-600">
// //                           Details
// //                         </label>
// //                         <textarea
// //                           rows={4}
// //                           required
// //                           value={editDetails}
// //                           onChange={(e) => setEditDetails(e.target.value)}
// //                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                         />
// //                       </div>

// //                       {editExistingImages.length > 0 && (
// //                         <div className="space-y-1.5">
// //                           <label className="text-xs font-semibold text-slate-600">
// //                             Current Images ({editExistingImages.length})
// //                           </label>
// //                           <ul className="flex flex-wrap gap-2">
// //                             {editExistingImages.map((url, idx) => (
// //                               <li
// //                                 key={`${url}-${idx}`}
// //                                 className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-xs font-medium text-slate-700"
// //                               >
// //                                 <span>Angle {idx + 1}</span>
// //                                 <button
// //                                   type="button"
// //                                   onClick={() =>
// //                                     setEditExistingImages((prev) =>
// //                                       prev.filter((_, i) => i !== idx)
// //                                     )
// //                                   }
// //                                   className="text-red-500 hover:text-red-700 cursor-pointer"
// //                                   aria-label={`Remove angle ${idx + 1}`}
// //                                 >
// //                                   <X className="w-3.5 h-3.5" />
// //                                 </button>
// //                               </li>
// //                             ))}
// //                           </ul>
// //                         </div>
// //                       )}

// //                       <div className="space-y-1.5">
// //                         <label className="text-xs font-semibold text-slate-600">
// //                           Add More Angle Images
// //                         </label>
// //                         <input
// //                           type="file"
// //                           accept="image/*"
// //                           multiple
// //                           onChange={(e) =>
// //                             setEditNewFiles(Array.from(e.target.files || []))
// //                           }
// //                           className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-sky-500 file:text-white file:font-semibold hover:file:bg-sky-600 cursor-pointer"
// //                         />
// //                       </div>

// //                       <div className="pt-2 flex items-center justify-end gap-3">
// //                         <button
// //                           type="button"
// //                           onClick={cancelEditingCurrent}
// //                           className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
// //                         >
// //                           Cancel
// //                         </button>

// //                         <button
// //                           type="submit"
// //                           disabled={updateMutation.isPending}
// //                           className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
// //                         >
// //                           <Check className="w-4 h-4" />
// //                           <span>
// //                             {updateMutation.isPending
// //                               ? "Saving..."
// //                               : "Save Changes"}
// //                           </span>
// //                         </button>
// //                       </div>
// //                     </form>
// //                   )}
// //                 </div>
// //               ) : isPending ? (
// //                 <div className="bg-white rounded-2xl border border-slate-200/90 p-14 flex flex-col items-center justify-center gap-3">
// //                   <Loader2 className="w-7 h-7 text-sky-500 animate-spin" />
// //                   <p className="text-xs font-medium text-slate-500">
// //                     Loading properties...
// //                   </p>
// //                 </div>
// //               ) : filteredProperties.length === 0 ? (
// //                 <div className="bg-white rounded-2xl border border-slate-200/90 p-10 text-center space-y-3">
// //                   <p className="text-sm font-medium text-slate-600">
// //                     {searchQuery
// //                       ? `No properties matching "${searchQuery}".`
// //                       : "No properties yet."}
// //                   </p>
// //                   {searchQuery ? (
// //                     <button
// //                       type="button"
// //                       onClick={() => setSearchQuery("")}
// //                       className="px-4 py-2 rounded-xl bg-sky-50 text-sky-700 text-xs font-semibold cursor-pointer"
// //                     >
// //                       Clear Search
// //                     </button>
// //                   ) : (
// //                     <button
// //                       type="button"
// //                       onClick={() => setShowCreateModal(true)}
// //                       className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-semibold cursor-pointer"
// //                     >
// //                       Add Property
// //                     </button>
// //                   )}
// //                 </div>
// //               ) : (
// //                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
// //                   {filteredProperties.map((item) => {
// //                     const cover = item.images?.[0];
// //                     const angleCount = item.images?.length || 0;
// //                     const isDeletingThis =
// //                       deleteMutation.isPending &&
// //                       deleteMutation.variables === item._id;

// //                     return (
// //                       <article
// //                         key={item._id}
// //                         onClick={() => openPropertyDetail(item)}
// //                         role="button"
// //                         tabIndex={0}
// //                         onKeyDown={(e) => {
// //                           if (e.key === "Enter" || e.key === " ") {
// //                             e.preventDefault();
// //                             openPropertyDetail(item);
// //                           }
// //                         }}
// //                         className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden flex flex-col justify-between hover:border-sky-400 shadow-2xs transition cursor-pointer"
// //                       >
// //                         <div>
// //                           <div className="relative h-44 w-full bg-slate-900">
// //                             {cover ? (
// //                               <img
// //                                 src={cover}
// //                                 alt={item.title}
// //                                 className="w-full h-full object-cover"
// //                               />
// //                             ) : (
// //                               <div className="w-full h-full flex items-center justify-center text-xs font-medium text-slate-400">
// //                                 No Image
// //                               </div>
// //                             )}

// //                             <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/95 text-sky-700 text-[11px] font-semibold shadow-2xs">
// //                               {item.category || "Fabrication"}
// //                             </span>

// //                             <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-white/95 text-slate-800 text-[11px] font-semibold flex items-center gap-1 shadow-2xs">
// //                               <Layers className="w-3 h-3 text-orange-500" />
// //                               {angleCount} {angleCount === 1 ? "Angle" : "Angles"}
// //                             </span>
// //                           </div>

// //                           <div className="p-4 space-y-2">
// //                             <h3 className="text-base font-bold text-slate-900">
// //                               {item.title}
// //                             </h3>
// //                             <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
// //                               <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
// //                               {item.location}
// //                             </p>
// //                             <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
// //                               {item.details}
// //                             </p>
// //                           </div>
// //                         </div>

// //                         <div
// //                           className="px-4 py-3 border-t border-slate-100 flex items-center justify-between"
// //                           onClick={(e) => e.stopPropagation()}
// //                         >
// //                           <span className="px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-600 text-[11px] font-semibold">
// //                             {item.status || "Completed"}
// //                           </span>

// //                           <button
// //                             type="button"
// //                             disabled={isDeletingThis}
// //                             onClick={() => deleteMutation.mutate(item._id)}
// //                             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
// //                           >
// //                             <Trash2 className="w-3.5 h-3.5" />
// //                             <span>
// //                               {isDeletingThis ? "Deleting..." : "Delete"}
// //                             </span>
// //                           </button>
// //                         </div>
// //                       </article>
// //                     );
// //                   })}
// //                 </div>
// //               )}
// //             </>
// //           )}

// //           {/* CLIENTS TAB */}
// //           {activeTab === "clients" && (
// //             <div className="space-y-5">
// //               <form
// //                 onSubmit={handleAddClient}
// //                 className="bg-white rounded-2xl border border-slate-200/90 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-2xs"
// //               >
// //                 <input
// //                   type="text"
// //                   required
// //                   value={newClientName}
// //                   onChange={(e) => setNewClientName(e.target.value)}
// //                   placeholder="Client Name"
// //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                 />
// //                 <input
// //                   type="text"
// //                   required
// //                   value={newClientLocation}
// //                   onChange={(e) => setNewClientLocation(e.target.value)}
// //                   placeholder="Location (e.g. Apapa, Lagos)"
// //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                 />
// //                 <input
// //                   type="text"
// //                   value={newClientSector}
// //                   onChange={(e) => setNewClientSector(e.target.value)}
// //                   placeholder="Sector (optional)"
// //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                 />
// //                 <button
// //                   type="submit"
// //                   className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition cursor-pointer"
// //                 >
// //                   Add Client
// //                 </button>
// //               </form>

// //               <ul className="bg-white rounded-2xl border border-slate-200/90 divide-y divide-slate-100 shadow-2xs">
// //                 {filteredClients.map((client) => (
// //                   <li
// //                     key={client.id}
// //                     className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/80 transition"
// //                   >
// //                     <div className="space-y-1">
// //                       <h3 className="text-sm font-bold text-slate-900">
// //                         {client.name}
// //                       </h3>
// //                       <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
// //                         <span>{client.location}</span>
// //                         <span className="px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[11px] font-medium">
// //                           {client.sector}
// //                         </span>
// //                       </div>
// //                     </div>

// //                     <button
// //                       type="button"
// //                       onClick={() =>
// //                         setClients((prev) =>
// //                           prev.filter((c) => c.id !== client.id)
// //                         )
// //                       }
// //                       className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition self-end sm:self-center cursor-pointer"
// //                       aria-label={`Remove ${client.name}`}
// //                     >
// //                       <Trash2 className="w-4 h-4" />
// //                     </button>
// //                   </li>
// //                 ))}
// //               </ul>
// //             </div>
// //           )}

// //           {/* SETTINGS TAB */}
// //           {activeTab === "settings" && (
// //             <div className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5 max-w-2xl shadow-2xs">
// //               <div>
// //                 <h3 className="text-base font-bold text-slate-900">
// //                   API & Subdomain Settings
// //                 </h3>
// //                 <p className="text-xs text-slate-500 mt-1">
// //                   Subdomain:{" "}
// //                   <span className="font-semibold text-sky-600">
// //                     admin.chicotechnicalworks.com
// //                   </span>
// //                 </p>
// //               </div>

// //               <div className="space-y-1.5">
// //                 <label className="text-xs font-semibold text-slate-600">
// //                   Backend API URL
// //                 </label>
// //                 <input
// //                   type="text"
// //                   readOnly
// //                   value={apiUrlDisplay}
// //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
// //                 />
// //               </div>

// //               <div className="space-y-1.5">
// //                 <label className="text-xs font-semibold text-slate-600">
// //                   Image Angles
// //                 </label>
// //                 <ul className="flex flex-wrap gap-2">
// //                   {ANGLE_HINTS.map((label, idx) => (
// //                     <li
// //                       key={label}
// //                       className="px-3 py-1 rounded-full bg-sky-50 text-sky-700 text-xs font-medium"
// //                     >
// //                       {idx + 1}. {label}
// //                     </li>
// //                   ))}
// //                 </ul>
// //               </div>
// //             </div>
// //           )}
// //         </main>
// //       </div>

// //       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
// //       {showCreateModal && (
// //         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
// //           <div
// //             className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
// //             onClick={() => setShowCreateModal(false)}
// //           />
// //           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xl">
// //             <div className="flex items-center justify-between">
// //               <h2 className="text-lg font-bold text-slate-900">
// //                 Add Property
// //               </h2>
// //               <button
// //                 type="button"
// //                 onClick={() => setShowCreateModal(false)}
// //                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
// //               >
// //                 <X className="w-4 h-4" />
// //               </button>
// //             </div>

// //             <form onSubmit={handleCreateSubmit} className="space-y-4">
// //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// //                 <div className="space-y-1">
// //                   <label className="text-xs font-semibold text-slate-600">
// //                     Title
// //                   </label>
// //                   <input
// //                     type="text"
// //                     required
// //                     value={title}
// //                     onChange={(e) => setTitle(e.target.value)}
// //                     placeholder="Steel Platform Installation"
// //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                   />
// //                 </div>

// //                 <div className="space-y-1">
// //                   <label className="text-xs font-semibold text-slate-600">
// //                     Location
// //                   </label>
// //                   <input
// //                     type="text"
// //                     required
// //                     value={location}
// //                     onChange={(e) => setLocation(e.target.value)}
// //                     placeholder="Apapa, Lagos"
// //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                   />
// //                 </div>
// //               </div>

// //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// //                 <div className="space-y-1">
// //                   <label className="text-xs font-semibold text-slate-600">
// //                     Category
// //                   </label>
// //                   <input
// //                     type="text"
// //                     required
// //                     value={category}
// //                     onChange={(e) => setCategory(e.target.value)}
// //                     placeholder="Fabrication"
// //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                   />
// //                 </div>

// //                 <div className="space-y-1">
// //                   <label className="text-xs font-semibold text-slate-600">
// //                     Status
// //                   </label>
// //                   <input
// //                     type="text"
// //                     required
// //                     value={status}
// //                     onChange={(e) => setStatus(e.target.value)}
// //                     placeholder="Completed"
// //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                   />
// //                 </div>
// //               </div>

// //               <div className="space-y-1">
// //                 <label className="text-xs font-semibold text-slate-600">
// //                   Specs (comma-separated)
// //                 </label>
// //                 <input
// //                   type="text"
// //                   value={specsText}
// //                   onChange={(e) => setSpecsText(e.target.value)}
// //                   placeholder="Steel, Welding, HSSE"
// //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                 />
// //               </div>

// //               <div className="space-y-1">
// //                 <label className="text-xs font-semibold text-slate-600">
// //                   Details
// //                 </label>
// //                 <textarea
// //                   rows={3}
// //                   required
// //                   value={details}
// //                   onChange={(e) => setDetails(e.target.value)}
// //                   placeholder="Project scope and site overview..."
// //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-500"
// //                 />
// //               </div>

// //               <div className="space-y-1.5">
// //                 <label className="text-xs font-semibold text-slate-600">
// //                   Project Images (Front, Side, Back, Top angles)
// //                 </label>
// //                 <input
// //                   type="file"
// //                   accept="image/*"
// //                   multiple
// //                   onChange={(e) =>
// //                     setSelectedFiles(Array.from(e.target.files || []))
// //                   }
// //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-sky-500 file:text-white file:font-semibold hover:file:bg-sky-600 cursor-pointer"
// //                 />
// //                 {selectedFiles.length > 0 && (
// //                   <p className="text-xs font-medium text-sky-600">
// //                     {selectedFiles.length} file(s) selected:{" "}
// //                     {selectedFiles.map((f) => f.name).join(", ")}
// //                   </p>
// //                 )}
// //               </div>

// //               <div className="pt-2 flex justify-end gap-3">
// //                 <button
// //                   type="button"
// //                   onClick={() => setShowCreateModal(false)}
// //                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
// //                 >
// //                   Cancel
// //                 </button>
// //                 <button
// //                   type="submit"
// //                   disabled={createMutation.isPending}
// //                   className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
// //                 >
// //                   {createMutation.isPending ? "Uploading..." : "Save Property"}
// //                 </button>
// //               </div>
// //             </form>
// //           </div>
// //         </div>
// //       )}
// //     </div>
// //   );
// // }

// // // import { useEffect, useMemo, useState, type FormEvent } from "react";
// // // import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// // // import {
// // //   Building2,
// // //   Users,
// // //   Settings,
// // //   Plus,
// // //   Trash2,
// // //   LogOut,
// // //   MapPin,
// // //   Layers,
// // //   Loader2,
// // //   X,
// // //   RefreshCw,
// // //   ArrowLeft,
// // //   Pencil,
// // //   Check,
// // //   Search,
// // // } from "lucide-react";
// // // import {
// // //   createProperty,
// // //   deleteProperty,
// // //   fetchProperties,
// // //   getApiBaseUrl,
// // //   setAuthToken,
// // //   updateProperty,
// // //   type ClientRecord,
// // //   type PropertyRecord,
// // // } from "../lib/adminApi";

// // // type NavTab = "properties" | "clients" | "settings";

// // // const ANGLE_HINTS = [
// // //   "Front View",
// // //   "Side View",
// // //   "Back View",
// // //   "Top View",
// // //   "Detail View",
// // // ];

// // // const INITIAL_CLIENTS: ClientRecord[] = [
// // //   {
// // //     id: "1",
// // //     name: "Crown Flour Mills",
// // //     location: "Apapa, Lagos",
// // //     sector: "Milling & Food Processing",
// // //   },
// // //   {
// // //     id: "2",
// // //     name: "Bajaj Steel",
// // //     location: "Ghana",
// // //     sector: "Steel & Industrial Fabrication",
// // //   },
// // //   {
// // //     id: "3",
// // //     name: "BUA Flour Mills",
// // //     location: "Apapa, Lagos",
// // //     sector: "Milling & Industrial Systems",
// // //   },
// // //   {
// // //     id: "4",
// // //     name: "Olam Agri",
// // //     location: "Ghana",
// // //     sector: "Agri-Industrial Operations",
// // //   },
// // // ];

// // // interface AdminDashboardProps {
// // //   onLogout: () => void;
// // // }

// // // export function AdminDashboard({ onLogout }: AdminDashboardProps) {
// // //   const queryClient = useQueryClient();
// // //   const [activeTab, setActiveTab] = useState<NavTab>("properties");
// // //   const [searchQuery, setSearchQuery] = useState("");
// // //   const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
// // //     null,
// // //   );
// // //   const [activeAngleIdx, setActiveAngleIdx] = useState(0);
// // //   const [isEditing, setIsEditing] = useState(false);

// // //   const [showCreateModal, setShowCreateModal] = useState(false);
// // //   const [actionError, setActionError] = useState<string | null>(null);
// // //   const [actionSuccess, setActionSuccess] = useState<string | null>(null);

// // //   // Create form state
// // //   const [title, setTitle] = useState("");
// // //   const [location, setLocation] = useState("");
// // //   const [category, setCategory] = useState("Fabrication");
// // //   const [status, setStatus] = useState("Completed");
// // //   const [specsText, setSpecsText] = useState("");
// // //   const [details, setDetails] = useState("");
// // //   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

// // //   // Edit form state for selected property
// // //   const [editTitle, setEditTitle] = useState("");
// // //   const [editLocation, setEditLocation] = useState("");
// // //   const [editCategory, setEditCategory] = useState("");
// // //   const [editStatus, setEditStatus] = useState("");
// // //   const [editSpecsText, setEditSpecsText] = useState("");
// // //   const [editDetails, setEditDetails] = useState("");
// // //   const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
// // //   const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

// // //   // Clients & settings state
// // //   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
// // //   const [newClientName, setNewClientName] = useState("");
// // //   const [newClientLocation, setNewClientLocation] = useState("");
// // //   const [newClientSector, setNewClientSector] = useState("");
// // //   const apiUrlDisplay = getApiBaseUrl();

// // //   const {
// // //     data: properties = [],
// // //     isPending,
// // //     isFetching,
// // //     isError,
// // //     error,
// // //     refetch,
// // //   } = useQuery<PropertyRecord[]>({
// // //     queryKey: ["projects"],
// // //     queryFn: fetchProperties,
// // //   });

// // //   const filteredProperties = useMemo(() => {
// // //     const q = searchQuery.trim().toLowerCase();
// // //     if (!q) return properties;
// // //     return properties.filter(
// // //       (item) =>
// // //         item.title.toLowerCase().includes(q) ||
// // //         item.location.toLowerCase().includes(q) ||
// // //         item.category.toLowerCase().includes(q) ||
// // //         item.status.toLowerCase().includes(q),
// // //     );
// // //   }, [properties, searchQuery]);

// // //   const filteredClients = useMemo(() => {
// // //     const q = searchQuery.trim().toLowerCase();
// // //     if (!q) return clients;
// // //     return clients.filter(
// // //       (c) =>
// // //         c.name.toLowerCase().includes(q) ||
// // //         c.location.toLowerCase().includes(q) ||
// // //         c.sector.toLowerCase().includes(q),
// // //     );
// // //   }, [clients, searchQuery]);

// // //   const selectedProperty =
// // //     properties.find((p) => p._id === selectedPropertyId) || null;

// // //   useEffect(() => {
// // //     if (selectedPropertyId) {
// // //       window.location.hash = `property-${selectedPropertyId}`;
// // //     } else if (window.location.hash.startsWith("#property-")) {
// // //       window.history.replaceState(
// // //         null,
// // //         "",
// // //         window.location.pathname + window.location.search,
// // //       );
// // //     }
// // //   }, [selectedPropertyId]);

// // //   function openPropertyDetail(item: PropertyRecord) {
// // //     setActionError(null);
// // //     setActionSuccess(null);
// // //     setSelectedPropertyId(item._id);
// // //     setActiveAngleIdx(0);
// // //     setIsEditing(false);
// // //     setEditTitle(item.title);
// // //     setEditLocation(item.location);
// // //     setEditCategory(item.category);
// // //     setEditStatus(item.status);
// // //     setEditSpecsText((item.specs || []).join(", "));
// // //     setEditDetails(item.details);
// // //     setEditExistingImages(item.images || []);
// // //     setEditNewFiles([]);
// // //   }

// // //   function startEditingCurrent() {
// // //     if (!selectedProperty) return;
// // //     setActionError(null);
// // //     setEditTitle(selectedProperty.title);
// // //     setEditLocation(selectedProperty.location);
// // //     setEditCategory(selectedProperty.category);
// // //     setEditStatus(selectedProperty.status);
// // //     setEditSpecsText((selectedProperty.specs || []).join(", "));
// // //     setEditDetails(selectedProperty.details);
// // //     setEditExistingImages(selectedProperty.images || []);
// // //     setEditNewFiles([]);
// // //     setIsEditing(true);
// // //   }

// // //   function cancelEditingCurrent() {
// // //     setIsEditing(false);
// // //     setEditNewFiles([]);
// // //     setActionError(null);
// // //   }

// // //   const createMutation = useMutation({
// // //     mutationFn: createProperty,
// // //     onSuccess: async () => {
// // //       setActionError(null);
// // //       setActionSuccess("Property added.");
// // //       setTitle("");
// // //       setLocation("");
// // //       setCategory("Fabrication");
// // //       setStatus("Completed");
// // //       setSpecsText("");
// // //       setDetails("");
// // //       setSelectedFiles([]);
// // //       setShowCreateModal(false);
// // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // //     },
// // //     onError: (err: unknown) => {
// // //       setActionError(
// // //         err instanceof Error ? err.message : "Error creating property.",
// // //       );
// // //     },
// // //   });

// // //   const updateMutation = useMutation({
// // //     mutationFn: updateProperty,
// // //     onSuccess: async () => {
// // //       setActionError(null);
// // //       setActionSuccess("Changes saved.");
// // //       setIsEditing(false);
// // //       setEditNewFiles([]);
// // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // //     },
// // //     onError: (err: unknown) => {
// // //       setActionError(
// // //         err instanceof Error ? err.message : "Failed to save changes.",
// // //       );
// // //     },
// // //   });

// // //   const deleteMutation = useMutation({
// // //     mutationFn: deleteProperty,
// // //     onSuccess: async (_data, deletedId) => {
// // //       setActionError(null);
// // //       setActionSuccess("Property deleted.");
// // //       if (selectedPropertyId === deletedId) {
// // //         setSelectedPropertyId(null);
// // //       }
// // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // //     },
// // //     onError: (err: unknown) => {
// // //       setActionError(
// // //         err instanceof Error ? err.message : "Failed to delete property.",
// // //       );
// // //     },
// // //   });

// // //   function handleCreateSubmit(e: FormEvent) {
// // //     e.preventDefault();
// // //     setActionError(null);
// // //     const specs = specsText
// // //       .split(",")
// // //       .map((s) => s.trim())
// // //       .filter(Boolean);

// // //     createMutation.mutate({
// // //       title,
// // //       location,
// // //       category,
// // //       status,
// // //       details,
// // //       specs,
// // //       images: selectedFiles,
// // //     });
// // //   }

// // //   function handleUpdateSubmit(e: FormEvent) {
// // //     e.preventDefault();
// // //     if (!selectedProperty) return;
// // //     setActionError(null);

// // //     const specs = editSpecsText
// // //       .split(",")
// // //       .map((s) => s.trim())
// // //       .filter(Boolean);

// // //     updateMutation.mutate({
// // //       id: selectedProperty._id,
// // //       title: editTitle,
// // //       location: editLocation,
// // //       category: editCategory,
// // //       status: editStatus,
// // //       details: editDetails,
// // //       specs,
// // //       existingImages: editExistingImages,
// // //       newImages: editNewFiles,
// // //     });
// // //   }

// // //   function handleAddClient(e: FormEvent) {
// // //     e.preventDefault();
// // //     if (!newClientName.trim() || !newClientLocation.trim()) return;
// // //     setClients((prev) => [
// // //       ...prev,
// // //       {
// // //         id: String(Date.now()),
// // //         name: newClientName.trim(),
// // //         location: newClientLocation.trim(),
// // //         sector: newClientSector.trim() || "Industrial Engineering",
// // //       },
// // //     ]);
// // //     setNewClientName("");
// // //     setNewClientLocation("");
// // //     setNewClientSector("");
// // //   }

// // //   function handleSignOut() {
// // //     setAuthToken(null);
// // //     onLogout();
// // //   }

// // //   const combinedError =
// // //     actionError ||
// // //     (isError
// // //       ? error instanceof Error
// // //         ? error.message
// // //         : "Could not load properties."
// // //       : null);

// // //   return (
// // //     <div className="min-h-screen bg-[#F4F6FA] text-slate-800">
// // //       {/* Fixed Left Sidebar on Desktop */}
// // //       <aside className="w-full lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:h-screen bg-[#1E293B] text-slate-100 p-5 flex flex-col justify-between z-40 border-r border-slate-700/40">
// // //         <div className="space-y-7">
// // //           <div>
// // //             <span className="inline-block px-2.5 py-0.5 rounded-md bg-blue-500/20 text-blue-300 text-[10px] font-bold uppercase tracking-widest">
// // //               Admin
// // //             </span>
// // //             <h2 className="text-lg font-extrabold tracking-tight text-white mt-2">
// // //               CHICO Technical<span className="text-red-500">.</span>
// // //             </h2>
// // //           </div>

// // //           <div className="space-y-1.5">
// // //             <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
// // //               Menu
// // //             </p>
// // //             <nav className="flex lg:flex-col gap-1.5 overflow-x-auto">
// // //               <button
// // //                 type="button"
// // //                 onClick={() => {
// // //                   setActiveTab("properties");
// // //                   setSelectedPropertyId(null);
// // //                 }}
// // //                 className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
// // //                   activeTab === "properties"
// // //                     ? "bg-blue-500/20 text-purple-200 border border-purple-400/25"
// // //                     : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
// // //                 }`}
// // //               >
// // //                 <Building2 className="w-4 h-4 text-sky-400" />
// // //                 <span>Properties</span>
// // //               </button>

// // //               <button
// // //                 type="button"
// // //                 onClick={() => {
// // //                   setActiveTab("clients");
// // //                   setSelectedPropertyId(null);
// // //                 }}
// // //                 className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
// // //                   activeTab === "clients"
// // //                     ? "bg-blue-500/20 text-purple-200 border border-purple-400/25"
// // //                     : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
// // //                 }`}
// // //               >
// // //                 <Users className="w-4 h-4 text-sky-400" />
// // //                 <span>Clients</span>
// // //               </button>

// // //               <button
// // //                 type="button"
// // //                 onClick={() => {
// // //                   setActiveTab("settings");
// // //                   setSelectedPropertyId(null);
// // //                 }}
// // //                 className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition whitespace-nowrap cursor-pointer ${
// // //                   activeTab === "settings"
// // //                     ? "bg-blue-500/20 text-purple-200 border border-purple-400/25"
// // //                     : "text-slate-300 hover:bg-slate-800/80 hover:text-white"
// // //                 }`}
// // //               >
// // //                 <Settings className="w-4 h-4 text-sky-400" />
// // //                 <span>Settings</span>
// // //               </button>
// // //             </nav>
// // //           </div>
// // //         </div>

// // //         <button
// // //           type="button"
// // //           onClick={handleSignOut}
// // //           className="mt-6 lg:mt-0 flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-red-600 text-xs font-semibold text-slate-200 hover:text-white transition cursor-pointer"
// // //         >
// // //           <LogOut className="w-4 h-4" />
// // //           <span>Sign Out</span>
// // //         </button>
// // //       </aside>

// // //       {/* Main Content Area Offset for Fixed Sidebar */}
// // //       <div className="lg:pl-64 min-h-screen flex flex-col">
// // //         {/* Sticky Top Header with Search Bar */}
// // //         <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-5 sm:px-8 py-3.5">
// // //           <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
// // //             <div className="flex items-center gap-3 flex-1 max-w-md">
// // //               <div className="relative flex-1">
// // //                 <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
// // //                 <input
// // //                   type="text"
// // //                   value={searchQuery}
// // //                   onChange={(e) => setSearchQuery(e.target.value)}
// // //                   placeholder="Search..."
// // //                   className="w-full pl-9 pr-8 py-2 rounded-xl bg-slate-100/90 border border-slate-200/70 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-sky-400 transition"
// // //                 />
// // //                 {searchQuery && (
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => setSearchQuery("")}
// // //                     className="text-slate-400 hover:text-slate-700 absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
// // //                     aria-label="Clear search"
// // //                   >
// // //                     <X className="w-3.5 h-3.5" />
// // //                   </button>
// // //                 )}
// // //               </div>
// // //             </div>

// // //             <div className="flex items-center justify-between md:justify-end gap-3">
// // //               <div className="flex items-center gap-2">
// // //                 <span className="px-2.5 py-1 rounded-full bg-purple-100/80 text-purple-700 text-[11px] font-semibold capitalize">
// // //                   {selectedProperty ? "Property Detail" : activeTab}
// // //                 </span>
// // //                 <span className="hidden sm:inline-block text-xs font-medium text-slate-500">
// // //                   CHICO Technical Works
// // //                 </span>
// // //               </div>

// // //               {activeTab === "properties" && !selectedProperty && (
// // //                 <div className="flex items-center gap-2">
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => refetch()}
// // //                     disabled={isFetching}
// // //                     className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-700 transition cursor-pointer"
// // //                     aria-label="Refresh properties"
// // //                   >
// // //                     <RefreshCw
// // //                       className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
// // //                     />
// // //                   </button>
// // //                   <button
// // //                     type="button"
// // //                     onClick={() => {
// // //                       setActionError(null);
// // //                       setShowCreateModal(true);
// // //                     }}
// // //                     className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
// // //                   >
// // //                     <Plus className="w-4 h-4" />
// // //                     <span>Add Property</span>
// // //                   </button>
// // //                 </div>
// // //               )}
// // //             </div>
// // //           </div>
// // //         </header>

// // //         <main className="flex-1 px-5 sm:px-8 py-6 space-y-6">
// // //           <div className="flex items-center justify-between">
// // //             <div>
// // //               <h1 className="text-xl sm:text-2xl font-bold text-slate-900 capitalize">
// // //                 {selectedProperty ? selectedProperty.title : activeTab}
// // //               </h1>
// // //               <p className="text-xs text-slate-500 mt-0.5">
// // //                 {activeTab === "properties" && !selectedProperty
// // //                   ? `${filteredProperties.length} ${
// // //                       filteredProperties.length === 1
// // //                         ? "property"
// // //                         : "properties"
// // //                     } available`
// // //                   : activeTab === "clients"
// // //                     ? `${filteredClients.length} active clients`
// // //                     : "Workspace & API settings"}
// // //               </p>
// // //             </div>
// // //           </div>

// // //           {combinedError && (
// // //             <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
// // //               {combinedError}
// // //             </div>
// // //           )}

// // //           {actionSuccess && (
// // //             <div className="p-3.5 rounded-xl bg-purple-50 border border-purple-200 text-xs font-semibold text-purple-800 flex items-center justify-between">
// // //               <span>{actionSuccess}</span>
// // //               <button
// // //                 type="button"
// // //                 onClick={() => setActionSuccess(null)}
// // //                 className="text-purple-700 hover:text-purple-950 cursor-pointer"
// // //               >
// // //                 <X className="w-4 h-4" />
// // //               </button>
// // //             </div>
// // //           )}

// // //           {/* PROPERTIES TAB */}
// // //           {activeTab === "properties" && (
// // //             <>
// // //               {selectedProperty ? (
// // //                 <div className="space-y-5">
// // //                   <div className="flex flex-wrap items-center justify-between gap-3">
// // //                     <button
// // //                       type="button"
// // //                       onClick={() => {
// // //                         setSelectedPropertyId(null);
// // //                         setIsEditing(false);
// // //                       }}
// // //                       className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
// // //                     >
// // //                       <ArrowLeft className="w-4 h-4" />
// // //                       <span>Back</span>
// // //                     </button>

// // //                     <div className="flex items-center gap-2">
// // //                       {!isEditing && (
// // //                         <button
// // //                           type="button"
// // //                           onClick={startEditingCurrent}
// // //                           className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
// // //                         >
// // //                           <Pencil className="w-3.5 h-3.5" />
// // //                           <span>Edit</span>
// // //                         </button>
// // //                       )}

// // //                       <button
// // //                         type="button"
// // //                         disabled={deleteMutation.isPending}
// // //                         onClick={() =>
// // //                           deleteMutation.mutate(selectedProperty._id)
// // //                         }
// // //                         className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
// // //                       >
// // //                         <Trash2 className="w-3.5 h-3.5" />
// // //                         <span>
// // //                           {deleteMutation.isPending ? "Deleting..." : "Delete"}
// // //                         </span>
// // //                       </button>
// // //                     </div>
// // //                   </div>

// // //                   {/* Multi-Angle Gallery Viewer */}
// // //                   <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-xs">
// // //                     <div className="flex flex-wrap items-center justify-between gap-2">
// // //                       <span className="text-xs font-semibold text-slate-700">
// // //                         Angles ({selectedProperty.images.length}) ·{" "}
// // //                         <span className="font-mono text-sky-600">
// // //                           {selectedProperty._id}
// // //                         </span>
// // //                       </span>
// // //                       {selectedProperty.images.length > 0 && (
// // //                         <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-700 text-[11px] font-semibold">
// // //                           {ANGLE_HINTS[activeAngleIdx] ||
// // //                             `Angle ${activeAngleIdx + 1}`}
// // //                         </span>
// // //                       )}
// // //                     </div>

// // //                     {selectedProperty.images.length > 0 ? (
// // //                       <>
// // //                         <div className="relative h-64 sm:h-96 w-full rounded-xl overflow-hidden bg-slate-900">
// // //                           <img
// // //                             src={
// // //                               selectedProperty.images[activeAngleIdx] ||
// // //                               selectedProperty.images[0]
// // //                             }
// // //                             alt={`${selectedProperty.title} - ${
// // //                               ANGLE_HINTS[activeAngleIdx] ||
// // //                               `Angle ${activeAngleIdx + 1}`
// // //                             }`}
// // //                             className="w-full h-full object-cover"
// // //                           />
// // //                         </div>

// // //                         {selectedProperty.images.length > 1 && (
// // //                           <div className="flex gap-2.5 overflow-x-auto pb-1">
// // //                             {selectedProperty.images.map((imgUrl, idx) => (
// // //                               <button
// // //                                 key={`${imgUrl}-${idx}`}
// // //                                 type="button"
// // //                                 onClick={() => setActiveAngleIdx(idx)}
// // //                                 className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
// // //                                   activeAngleIdx === idx
// // //                                     ? "border-sky-500 ring-2 ring-sky-500/20"
// // //                                     : "border-slate-200 opacity-70 hover:opacity-100"
// // //                                 }`}
// // //                               >
// // //                                 <img
// // //                                   src={imgUrl}
// // //                                   alt={`${selectedProperty.title} view ${idx + 1}`}
// // //                                   className="w-full h-full object-cover"
// // //                                 />
// // //                               </button>
// // //                             ))}
// // //                           </div>
// // //                         )}
// // //                       </>
// // //                     ) : (
// // //                       <div className="h-48 rounded-xl bg-slate-100 flex items-center justify-center text-xs font-medium text-slate-400">
// // //                         No images attached
// // //                       </div>
// // //                     )}
// // //                   </div>

// // //                   {/* Read View or Edit Form */}
// // //                   {!isEditing ? (
// // //                     <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-xs">
// // //                       <div className="flex flex-wrap items-center gap-2">
// // //                         <span className="px-2.5 py-1 rounded-full bg-sky-100/80 text-sky-700 text-[11px] font-semibold">
// // //                           {selectedProperty.category}
// // //                         </span>
// // //                         <span className="px-2.5 py-1 rounded-full bg-purple-100/80 text-purple-700 text-[11px] font-semibold">
// // //                           {selectedProperty.status}
// // //                         </span>
// // //                       </div>

// // //                       <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
// // //                         {selectedProperty.title}
// // //                       </h2>

// // //                       <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
// // //                         <MapPin className="w-4 h-4 text-sky-500" />
// // //                         {selectedProperty.location}
// // //                       </p>

// // //                       {selectedProperty.specs &&
// // //                         selectedProperty.specs.length > 0 && (
// // //                           <ul className="flex flex-wrap gap-2 pt-1">
// // //                             {selectedProperty.specs.map((spec, idx) => (
// // //                               <li
// // //                                 key={`${spec}-${idx}`}
// // //                                 className="px-3 py-1 rounded-full bg-purple-50 border border-purple-200/70 text-purple-700 text-xs font-medium"
// // //                               >
// // //                                 {spec}
// // //                               </li>
// // //                             ))}
// // //                           </ul>
// // //                         )}

// // //                       <p className="text-sm text-slate-600 leading-relaxed pt-1">
// // //                         {selectedProperty.details}
// // //                       </p>
// // //                     </div>
// // //                   ) : (
// // //                     <form
// // //                       onSubmit={handleUpdateSubmit}
// // //                       className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4 shadow-xs"
// // //                     >
// // //                       <div className="flex items-center justify-between">
// // //                         <h3 className="text-base font-bold text-slate-900">
// // //                           Edit Property
// // //                         </h3>
// // //                         <button
// // //                           type="button"
// // //                           onClick={cancelEditingCurrent}
// // //                           className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
// // //                         >
// // //                           Cancel
// // //                         </button>
// // //                       </div>

// // //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // //                         <div className="space-y-1">
// // //                           <label className="text-xs font-semibold text-slate-600">
// // //                             Title
// // //                           </label>
// // //                           <input
// // //                             type="text"
// // //                             required
// // //                             value={editTitle}
// // //                             onChange={(e) => setEditTitle(e.target.value)}
// // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                           />
// // //                         </div>

// // //                         <div className="space-y-1">
// // //                           <label className="text-xs font-semibold text-slate-600">
// // //                             Location
// // //                           </label>
// // //                           <input
// // //                             type="text"
// // //                             required
// // //                             value={editLocation}
// // //                             onChange={(e) => setEditLocation(e.target.value)}
// // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                           />
// // //                         </div>
// // //                       </div>

// // //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // //                         <div className="space-y-1">
// // //                           <label className="text-xs font-semibold text-slate-600">
// // //                             Category
// // //                           </label>
// // //                           <input
// // //                             type="text"
// // //                             required
// // //                             value={editCategory}
// // //                             onChange={(e) => setEditCategory(e.target.value)}
// // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                           />
// // //                         </div>

// // //                         <div className="space-y-1">
// // //                           <label className="text-xs font-semibold text-slate-600">
// // //                             Status
// // //                           </label>
// // //                           <input
// // //                             type="text"
// // //                             required
// // //                             value={editStatus}
// // //                             onChange={(e) => setEditStatus(e.target.value)}
// // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                           />
// // //                         </div>
// // //                       </div>

// // //                       <div className="space-y-1">
// // //                         <label className="text-xs font-semibold text-slate-600">
// // //                           Specs (comma-separated)
// // //                         </label>
// // //                         <input
// // //                           type="text"
// // //                           value={editSpecsText}
// // //                           onChange={(e) => setEditSpecsText(e.target.value)}
// // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                         />
// // //                       </div>

// // //                       <div className="space-y-1">
// // //                         <label className="text-xs font-semibold text-slate-600">
// // //                           Details
// // //                         </label>
// // //                         <textarea
// // //                           rows={4}
// // //                           required
// // //                           value={editDetails}
// // //                           onChange={(e) => setEditDetails(e.target.value)}
// // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                         />
// // //                       </div>

// // //                       {editExistingImages.length > 0 && (
// // //                         <div className="space-y-1.5">
// // //                           <label className="text-xs font-semibold text-slate-600">
// // //                             Current Images ({editExistingImages.length})
// // //                           </label>
// // //                           <ul className="flex flex-wrap gap-2">
// // //                             {editExistingImages.map((url, idx) => (
// // //                               <li
// // //                                 key={`${url}-${idx}`}
// // //                                 className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 border border-purple-200/70 text-xs font-medium text-purple-800"
// // //                               >
// // //                                 <span>Angle {idx + 1}</span>
// // //                                 <button
// // //                                   type="button"
// // //                                   onClick={() =>
// // //                                     setEditExistingImages((prev) =>
// // //                                       prev.filter((_, i) => i !== idx),
// // //                                     )
// // //                                   }
// // //                                   className="text-red-500 hover:text-red-700 cursor-pointer"
// // //                                   aria-label={`Remove angle ${idx + 1}`}
// // //                                 >
// // //                                   <X className="w-3.5 h-3.5" />
// // //                                 </button>
// // //                               </li>
// // //                             ))}
// // //                           </ul>
// // //                         </div>
// // //                       )}

// // //                       <div className="space-y-1.5">
// // //                         <label className="text-xs font-semibold text-slate-600">
// // //                           Add More Angle Images
// // //                         </label>
// // //                         <input
// // //                           type="file"
// // //                           accept="image/*"
// // //                           multiple
// // //                           onChange={(e) =>
// // //                             setEditNewFiles(Array.from(e.target.files || []))
// // //                           }
// // //                           className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-800 file:text-white file:font-semibold hover:file:bg-sky-600 cursor-pointer"
// // //                         />
// // //                       </div>

// // //                       <div className="pt-2 flex items-center justify-end gap-3">
// // //                         <button
// // //                           type="button"
// // //                           onClick={cancelEditingCurrent}
// // //                           className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
// // //                         >
// // //                           Cancel
// // //                         </button>

// // //                         <button
// // //                           type="submit"
// // //                           disabled={updateMutation.isPending}
// // //                           className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
// // //                         >
// // //                           <Check className="w-4 h-4" />
// // //                           <span>
// // //                             {updateMutation.isPending
// // //                               ? "Saving..."
// // //                               : "Save Changes"}
// // //                           </span>
// // //                         </button>
// // //                       </div>
// // //                     </form>
// // //                   )}
// // //                 </div>
// // //               ) : isPending ? (
// // //                 <div className="bg-white rounded-2xl border border-slate-200/80 p-14 flex flex-col items-center justify-center gap-3">
// // //                   <Loader2 className="w-7 h-7 text-sky-500 animate-spin" />
// // //                   <p className="text-xs font-medium text-slate-500">
// // //                     Loading properties...
// // //                   </p>
// // //                 </div>
// // //               ) : filteredProperties.length === 0 ? (
// // //                 <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-3">
// // //                   <p className="text-sm font-medium text-slate-600">
// // //                     {searchQuery
// // //                       ? `No properties matching "${searchQuery}".`
// // //                       : "No properties yet."}
// // //                   </p>
// // //                   {searchQuery ? (
// // //                     <button
// // //                       type="button"
// // //                       onClick={() => setSearchQuery("")}
// // //                       className="px-4 py-2 rounded-xl bg-purple-100 text-purple-700 text-xs font-semibold cursor-pointer"
// // //                     >
// // //                       Clear Search
// // //                     </button>
// // //                   ) : (
// // //                     <button
// // //                       type="button"
// // //                       onClick={() => setShowCreateModal(true)}
// // //                       className="px-4 py-2 rounded-xl bg-sky-500 text-white text-xs font-semibold cursor-pointer"
// // //                     >
// // //                       Add Property
// // //                     </button>
// // //                   )}
// // //                 </div>
// // //               ) : (
// // //                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
// // //                   {filteredProperties.map((item) => {
// // //                     const cover = item.images?.[0];
// // //                     const angleCount = item.images?.length || 0;
// // //                     const isDeletingThis =
// // //                       deleteMutation.isPending &&
// // //                       deleteMutation.variables === item._id;

// // //                     return (
// // //                       <article
// // //                         key={item._id}
// // //                         onClick={() => openPropertyDetail(item)}
// // //                         role="button"
// // //                         tabIndex={0}
// // //                         onKeyDown={(e) => {
// // //                           if (e.key === "Enter" || e.key === " ") {
// // //                             e.preventDefault();
// // //                             openPropertyDetail(item);
// // //                           }
// // //                         }}
// // //                         className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden flex flex-col justify-between hover:border-sky-300 shadow-xs transition cursor-pointer"
// // //                       >
// // //                         <div>
// // //                           <div className="relative h-44 w-full bg-slate-900">
// // //                             {cover ? (
// // //                               <img
// // //                                 src={cover}
// // //                                 alt={item.title}
// // //                                 className="w-full h-full object-cover"
// // //                               />
// // //                             ) : (
// // //                               <div className="w-full h-full flex items-center justify-center text-xs font-medium text-slate-400">
// // //                                 No Image
// // //                               </div>
// // //                             )}

// // //                             <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-sky-100/95 text-sky-700 text-[11px] font-semibold">
// // //                               {item.category || "Fabrication"}
// // //                             </span>

// // //                             <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-purple-100/95 text-purple-800 text-[11px] font-semibold flex items-center gap-1">
// // //                               <Layers className="w-3 h-3" />
// // //                               {angleCount}{" "}
// // //                               {angleCount === 1 ? "Angle" : "Angles"}
// // //                             </span>
// // //                           </div>

// // //                           <div className="p-4 space-y-2">
// // //                             <h3 className="text-base font-bold text-slate-900">
// // //                               {item.title}
// // //                             </h3>
// // //                             <p className="flex items-center gap-1.5 text-xs font-medium text-slate-500">
// // //                               <MapPin className="w-3.5 h-3.5 text-sky-500 shrink-0" />
// // //                               {item.location}
// // //                             </p>
// // //                             <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
// // //                               {item.details}
// // //                             </p>
// // //                           </div>
// // //                         </div>

// // //                         <div
// // //                           className="px-4 py-3 border-t border-slate-100 flex items-center justify-between"
// // //                           onClick={(e) => e.stopPropagation()}
// // //                         >
// // //                           <span className="px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-[11px] font-medium">
// // //                             {item.status || "Completed"}
// // //                           </span>

// // //                           <button
// // //                             type="button"
// // //                             disabled={isDeletingThis}
// // //                             onClick={() => deleteMutation.mutate(item._id)}
// // //                             className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-semibold transition cursor-pointer"
// // //                           >
// // //                             <Trash2 className="w-3.5 h-3.5" />
// // //                             <span>
// // //                               {isDeletingThis ? "Deleting..." : "Delete"}
// // //                             </span>
// // //                           </button>
// // //                         </div>
// // //                       </article>
// // //                     );
// // //                   })}
// // //                 </div>
// // //               )}
// // //             </>
// // //           )}

// // //           {/* CLIENTS TAB (Clean List Form with Lilac Badges) */}
// // //           {activeTab === "clients" && (
// // //             <div className="space-y-5">
// // //               <form
// // //                 onSubmit={handleAddClient}
// // //                 className="bg-white rounded-2xl border border-slate-200/80 p-5 grid grid-cols-1 md:grid-cols-4 gap-3 shadow-xs"
// // //               >
// // //                 <input
// // //                   type="text"
// // //                   required
// // //                   value={newClientName}
// // //                   onChange={(e) => setNewClientName(e.target.value)}
// // //                   placeholder="Client Name"
// // //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                 />
// // //                 <input
// // //                   type="text"
// // //                   required
// // //                   value={newClientLocation}
// // //                   onChange={(e) => setNewClientLocation(e.target.value)}
// // //                   placeholder="Location (e.g. Apapa, Lagos)"
// // //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                 />
// // //                 <input
// // //                   type="text"
// // //                   value={newClientSector}
// // //                   onChange={(e) => setNewClientSector(e.target.value)}
// // //                   placeholder="Sector (optional)"
// // //                   className="px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                 />
// // //                 <button
// // //                   type="submit"
// // //                   className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-xs font-bold transition cursor-pointer"
// // //                 >
// // //                   Add Client
// // //                 </button>
// // //               </form>

// // //               <ul className="bg-white rounded-2xl border border-slate-200/80 divide-y divide-slate-100 shadow-xs">
// // //                 {filteredClients.map((client) => (
// // //                   <li
// // //                     key={client.id}
// // //                     className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
// // //                   >
// // //                     <div className="space-y-1">
// // //                       <h3 className="text-sm font-bold text-slate-900">
// // //                         {client.name}
// // //                       </h3>
// // //                       <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
// // //                         <span>{client.location}</span>
// // //                         <span className="px-2.5 py-0.5 rounded-full bg-purple-100/80 text-purple-700 text-[11px] font-medium">
// // //                           {client.sector}
// // //                         </span>
// // //                       </div>
// // //                     </div>

// // //                     <button
// // //                       type="button"
// // //                       onClick={() =>
// // //                         setClients((prev) =>
// // //                           prev.filter((c) => c.id !== client.id),
// // //                         )
// // //                       }
// // //                       className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition self-end sm:self-center cursor-pointer"
// // //                       aria-label={`Remove ${client.name}`}
// // //                     >
// // //                       <Trash2 className="w-4 h-4" />
// // //                     </button>
// // //                   </li>
// // //                 ))}
// // //               </ul>
// // //             </div>
// // //           )}

// // //           {/* SETTINGS TAB */}
// // //           {activeTab === "settings" && (
// // //             <div className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-5 max-w-2xl shadow-xs">
// // //               <div>
// // //                 <h3 className="text-base font-bold text-slate-900">
// // //                   API & Subdomain Settings
// // //                 </h3>
// // //                 <p className="text-xs text-slate-500 mt-1">
// // //                   Subdomain:{" "}
// // //                   <span className="font-semibold text-sky-600">
// // //                     admin.chicotechnicalworks.com
// // //                   </span>
// // //                 </p>
// // //               </div>

// // //               <div className="space-y-1.5">
// // //                 <label className="text-xs font-semibold text-slate-600">
// // //                   Backend API URL
// // //                 </label>
// // //                 <input
// // //                   type="text"
// // //                   readOnly
// // //                   value={apiUrlDisplay}
// // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs font-mono text-slate-700"
// // //                 />
// // //               </div>

// // //               <div className="space-y-1.5">
// // //                 <label className="text-xs font-semibold text-slate-600">
// // //                   Image Angles
// // //                 </label>
// // //                 <ul className="flex flex-wrap gap-2">
// // //                   {ANGLE_HINTS.map((label, idx) => (
// // //                     <li
// // //                       key={label}
// // //                       className="px-3 py-1 rounded-full bg-purple-100/80 text-purple-700 text-xs font-medium"
// // //                     >
// // //                       {idx + 1}. {label}
// // //                     </li>
// // //                   ))}
// // //                 </ul>
// // //               </div>
// // //             </div>
// // //           )}
// // //         </main>
// // //       </div>

// // //       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
// // //       {showCreateModal && (
// // //         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
// // //           <div
// // //             className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
// // //             onClick={() => setShowCreateModal(false)}
// // //           />
// // //           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-xl">
// // //             <div className="flex items-center justify-between">
// // //               <h2 className="text-lg font-bold text-slate-900">Add Property</h2>
// // //               <button
// // //                 type="button"
// // //                 onClick={() => setShowCreateModal(false)}
// // //                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
// // //               >
// // //                 <X className="w-4 h-4" />
// // //               </button>
// // //             </div>

// // //             <form onSubmit={handleCreateSubmit} className="space-y-4">
// // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // //                 <div className="space-y-1">
// // //                   <label className="text-xs font-semibold text-slate-600">
// // //                     Title
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     required
// // //                     value={title}
// // //                     onChange={(e) => setTitle(e.target.value)}
// // //                     placeholder="Steel Platform Installation"
// // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                   />
// // //                 </div>

// // //                 <div className="space-y-1">
// // //                   <label className="text-xs font-semibold text-slate-600">
// // //                     Location
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     required
// // //                     value={location}
// // //                     onChange={(e) => setLocation(e.target.value)}
// // //                     placeholder="Apapa, Lagos"
// // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                   />
// // //                 </div>
// // //               </div>

// // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // //                 <div className="space-y-1">
// // //                   <label className="text-xs font-semibold text-slate-600">
// // //                     Category
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     required
// // //                     value={category}
// // //                     onChange={(e) => setCategory(e.target.value)}
// // //                     placeholder="Fabrication"
// // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                   />
// // //                 </div>

// // //                 <div className="space-y-1">
// // //                   <label className="text-xs font-semibold text-slate-600">
// // //                     Status
// // //                   </label>
// // //                   <input
// // //                     type="text"
// // //                     required
// // //                     value={status}
// // //                     onChange={(e) => setStatus(e.target.value)}
// // //                     placeholder="Completed"
// // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                   />
// // //                 </div>
// // //               </div>

// // //               <div className="space-y-1">
// // //                 <label className="text-xs font-semibold text-slate-600">
// // //                   Specs (comma-separated)
// // //                 </label>
// // //                 <input
// // //                   type="text"
// // //                   value={specsText}
// // //                   onChange={(e) => setSpecsText(e.target.value)}
// // //                   placeholder="Steel, Welding, HSSE"
// // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                 />
// // //               </div>

// // //               <div className="space-y-1">
// // //                 <label className="text-xs font-semibold text-slate-600">
// // //                   Details
// // //                 </label>
// // //                 <textarea
// // //                   rows={3}
// // //                   required
// // //                   value={details}
// // //                   onChange={(e) => setDetails(e.target.value)}
// // //                   placeholder="Project scope and site overview..."
// // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-sm focus:bg-white focus:outline-none focus:border-sky-400"
// // //                 />
// // //               </div>

// // //               <div className="space-y-1.5">
// // //                 <label className="text-xs font-semibold text-slate-600">
// // //                   Project Images (Front, Side, Back, Top angles)
// // //                 </label>
// // //                 <input
// // //                   type="file"
// // //                   accept="image/*"
// // //                   multiple
// // //                   onChange={(e) =>
// // //                     setSelectedFiles(Array.from(e.target.files || []))
// // //                   }
// // //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-800 file:text-white file:font-semibold hover:file:bg-sky-600 cursor-pointer"
// // //                 />
// // //                 {selectedFiles.length > 0 && (
// // //                   <p className="text-xs font-medium text-sky-600">
// // //                     {selectedFiles.length} file(s) selected:{" "}
// // //                     {selectedFiles.map((f) => f.name).join(", ")}
// // //                   </p>
// // //                 )}
// // //               </div>

// // //               <div className="pt-2 flex justify-end gap-3">
// // //                 <button
// // //                   type="button"
// // //                   onClick={() => setShowCreateModal(false)}
// // //                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
// // //                 >
// // //                   Cancel
// // //                 </button>
// // //                 <button
// // //                   type="submit"
// // //                   disabled={createMutation.isPending}
// // //                   className="px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
// // //                 >
// // //                   {createMutation.isPending ? "Uploading..." : "Save Property"}
// // //                 </button>
// // //               </div>
// // //             </form>
// // //           </div>
// // //         </div>
// // //       )}
// // //     </div>
// // //   );
// // // }

// // // // import { useEffect, useState, type FormEvent } from "react";
// // // // import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// // // // import {
// // // //   Building2,
// // // //   Users,
// // // //   Settings,
// // // //   Plus,
// // // //   Trash2,
// // // //   LogOut,
// // // //   MapPin,
// // // //   Layers,
// // // //   Loader2,
// // // //   X,
// // // //   RefreshCw,
// // // //   ArrowLeft,
// // // //   Pencil,
// // // //   Check,
// // // // } from "lucide-react";
// // // // import {
// // // //   createProperty,
// // // //   deleteProperty,
// // // //   fetchProperties,
// // // //   getApiBaseUrl,
// // // //   setAuthToken,
// // // //   updateProperty,
// // // //   type ClientRecord,
// // // //   type PropertyRecord,
// // // // } from "../lib/adminApi";

// // // // type NavTab = "properties" | "clients" | "settings";

// // // // const ANGLE_HINTS = [
// // // //   "Front View",
// // // //   "Side View",
// // // //   "Back View",
// // // //   "Top View",
// // // //   "Detail View",
// // // // ];

// // // // const INITIAL_CLIENTS: ClientRecord[] = [
// // // //   {
// // // //     id: "1",
// // // //     name: "Crown Flour Mills",
// // // //     location: "Apapa, Lagos",
// // // //     sector: "Milling & Food Processing",
// // // //   },
// // // //   {
// // // //     id: "2",
// // // //     name: "Bajaj Steel",
// // // //     location: "Ghana",
// // // //     sector: "Steel & Industrial Fabrication",
// // // //   },
// // // //   {
// // // //     id: "3",
// // // //     name: "BUA Flour Mills",
// // // //     location: "Apapa, Lagos",
// // // //     sector: "Milling & Industrial Systems",
// // // //   },
// // // //   {
// // // //     id: "4",
// // // //     name: "Olam Agri",
// // // //     location: "Ghana",
// // // //     sector: "Agri-Industrial Operations",
// // // //   },
// // // // ];

// // // // interface AdminDashboardProps {
// // // //   onLogout: () => void;
// // // // }

// // // // export function AdminDashboard({ onLogout }: AdminDashboardProps) {
// // // //   const queryClient = useQueryClient();
// // // //   const [activeTab, setActiveTab] = useState<NavTab>("properties");
// // // //   const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
// // // //     null
// // // //   );
// // // //   const [activeAngleIdx, setActiveAngleIdx] = useState(0);
// // // //   const [isEditing, setIsEditing] = useState(false);

// // // //   const [showCreateModal, setShowCreateModal] = useState(false);
// // // //   const [actionError, setActionError] = useState<string | null>(null);
// // // //   const [actionSuccess, setActionSuccess] = useState<string | null>(null);

// // // //   // Create form state
// // // //   const [title, setTitle] = useState("");
// // // //   const [location, setLocation] = useState("");
// // // //   const [category, setCategory] = useState("Fabrication");
// // // //   const [status, setStatus] = useState("Completed");
// // // //   const [specsText, setSpecsText] = useState("");
// // // //   const [details, setDetails] = useState("");
// // // //   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

// // // //   // Edit form state for selected property
// // // //   const [editTitle, setEditTitle] = useState("");
// // // //   const [editLocation, setEditLocation] = useState("");
// // // //   const [editCategory, setEditCategory] = useState("");
// // // //   const [editStatus, setEditStatus] = useState("");
// // // //   const [editSpecsText, setEditSpecsText] = useState("");
// // // //   const [editDetails, setEditDetails] = useState("");
// // // //   const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
// // // //   const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

// // // //   // Clients & settings state
// // // //   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
// // // //   const [newClientName, setNewClientName] = useState("");
// // // //   const [newClientLocation, setNewClientLocation] = useState("");
// // // //   const [newClientSector, setNewClientSector] = useState("");
// // // //   const apiUrlDisplay = getApiBaseUrl();

// // // //   const {
// // // //     data: properties = [],
// // // //     isPending,
// // // //     isFetching,
// // // //     isError,
// // // //     error,
// // // //     refetch,
// // // //   } = useQuery<PropertyRecord[]>({
// // // //     queryKey: ["projects"],
// // // //     queryFn: fetchProperties,
// // // //   });

// // // //   const selectedProperty =
// // // //     properties.find((p) => p._id === selectedPropertyId) || null;

// // // //   useEffect(() => {
// // // //     if (selectedPropertyId) {
// // // //       window.location.hash = `property-${selectedPropertyId}`;
// // // //     } else if (window.location.hash.startsWith("#property-")) {
// // // //       window.history.replaceState(
// // // //         null,
// // // //         "",
// // // //         window.location.pathname + window.location.search
// // // //       );
// // // //     }
// // // //   }, [selectedPropertyId]);

// // // //   function openPropertyDetail(item: PropertyRecord) {
// // // //     setActionError(null);
// // // //     setActionSuccess(null);
// // // //     setSelectedPropertyId(item._id);
// // // //     setActiveAngleIdx(0);
// // // //     setIsEditing(false);
// // // //     setEditTitle(item.title);
// // // //     setEditLocation(item.location);
// // // //     setEditCategory(item.category);
// // // //     setEditStatus(item.status);
// // // //     setEditSpecsText((item.specs || []).join(", "));
// // // //     setEditDetails(item.details);
// // // //     setEditExistingImages(item.images || []);
// // // //     setEditNewFiles([]);
// // // //   }

// // // //   function startEditingCurrent() {
// // // //     if (!selectedProperty) return;
// // // //     setEditTitle(selectedProperty.title);
// // // //     setEditLocation(selectedProperty.location);
// // // //     setEditCategory(selectedProperty.category);
// // // //     setEditStatus(selectedProperty.status);
// // // //     setEditSpecsText((selectedProperty.specs || []).join(", "));
// // // //     setEditDetails(selectedProperty.details);
// // // //     setEditExistingImages(selectedProperty.images || []);
// // // //     setEditNewFiles([]);
// // // //     setIsEditing(true);
// // // //   }

// // // //   const createMutation = useMutation({
// // // //     mutationFn: createProperty,
// // // //     onSuccess: async () => {
// // // //       setActionError(null);
// // // //       setActionSuccess("Property created.");
// // // //       setTitle("");
// // // //       setLocation("");
// // // //       setCategory("Fabrication");
// // // //       setStatus("Completed");
// // // //       setSpecsText("");
// // // //       setDetails("");
// // // //       setSelectedFiles([]);
// // // //       setShowCreateModal(false);
// // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // //     },
// // // //     onError: (err: unknown) => {
// // // //       setActionError(
// // // //         err instanceof Error ? err.message : "Error creating property."
// // // //       );
// // // //     },
// // // //   });

// // // //   const updateMutation = useMutation({
// // // //     mutationFn: updateProperty,
// // // //     onSuccess: async () => {
// // // //       setActionError(null);
// // // //       setActionSuccess("Property changes saved.");
// // // //       setIsEditing(false);
// // // //       setEditNewFiles([]);
// // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // //     },
// // // //     onError: (err: unknown) => {
// // // //       setActionError(
// // // //         err instanceof Error ? err.message : "Failed to save property changes."
// // // //       );
// // // //     },
// // // //   });

// // // //   const deleteMutation = useMutation({
// // // //     mutationFn: deleteProperty,
// // // //     onSuccess: async (_data, deletedId) => {
// // // //       setActionError(null);
// // // //       setActionSuccess("Property deleted.");
// // // //       if (selectedPropertyId === deletedId) {
// // // //         setSelectedPropertyId(null);
// // // //       }
// // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // //     },
// // // //     onError: (err: unknown) => {
// // // //       setActionError(
// // // //         err instanceof Error ? err.message : "Failed to delete property."
// // // //       );
// // // //     },
// // // //   });

// // // //   function handleCreateSubmit(e: FormEvent) {
// // // //     e.preventDefault();
// // // //     setActionError(null);
// // // //     const specs = specsText
// // // //       .split(",")
// // // //       .map((s) => s.trim())
// // // //       .filter(Boolean);

// // // //     createMutation.mutate({
// // // //       title,
// // // //       location,
// // // //       category,
// // // //       status,
// // // //       details,
// // // //       specs,
// // // //       images: selectedFiles,
// // // //     });
// // // //   }

// // // //   function handleUpdateSubmit(e: FormEvent) {
// // // //     e.preventDefault();
// // // //     if (!selectedProperty) return;
// // // //     setActionError(null);

// // // //     const specs = editSpecsText
// // // //       .split(",")
// // // //       .map((s) => s.trim())
// // // //       .filter(Boolean);

// // // //     updateMutation.mutate({
// // // //       id: selectedProperty._id,
// // // //       title: editTitle,
// // // //       location: editLocation,
// // // //       category: editCategory,
// // // //       status: editStatus,
// // // //       details: editDetails,
// // // //       specs,
// // // //       existingImages: editExistingImages,
// // // //       newImages: editNewFiles,
// // // //     });
// // // //   }

// // // //   function handleAddClient(e: FormEvent) {
// // // //     e.preventDefault();
// // // //     if (!newClientName.trim() || !newClientLocation.trim()) return;
// // // //     setClients((prev) => [
// // // //       ...prev,
// // // //       {
// // // //         id: String(Date.now()),
// // // //         name: newClientName.trim(),
// // // //         location: newClientLocation.trim(),
// // // //         sector: newClientSector.trim() || "Industrial Engineering",
// // // //       },
// // // //     ]);
// // // //     setNewClientName("");
// // // //     setNewClientLocation("");
// // // //     setNewClientSector("");
// // // //   }

// // // //   function handleSignOut() {
// // // //     setAuthToken(null);
// // // //     onLogout();
// // // //   }

// // // //   const combinedError =
// // // //     actionError ||
// // // //     (isError
// // // //       ? error instanceof Error
// // // //         ? error.message
// // // //         : "Could not load properties."
// // // //       : null);

// // // //   return (
// // // //     <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
// // // //       {/* Fixed Sidebar on Desktop */}
// // // //       <aside className="w-full lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:h-screen glass-dark text-white p-5 flex flex-col justify-between z-40">
// // // //         <div className="space-y-8">
// // // //           <div className="flex items-center justify-between lg:block">
// // // //             <div>
// // // //               <span className="inline-block px-2 py-0.5 rounded bg-red-600 text-[10px] font-black uppercase tracking-widest">
// // // //                 Admin
// // // //               </span>
// // // //               <h2 className="text-lg font-black uppercase tracking-tight mt-1.5">
// // // //                 CHICO Technical<span className="text-orange-500">.</span>
// // // //               </h2>
// // // //             </div>
// // // //           </div>

// // // //           <nav className="flex lg:flex-col gap-2 overflow-x-auto">
// // // //             <button
// // // //               type="button"
// // // //               onClick={() => {
// // // //                 setActiveTab("properties");
// // // //                 setSelectedPropertyId(null);
// // // //               }}
// // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // //                 activeTab === "properties"
// // // //                   ? "bg-red-600 text-white"
// // // //                   : "text-slate-300 hover:bg-slate-800"
// // // //               }`}
// // // //             >
// // // //               <Building2 className="w-4 h-4" />
// // // //               <span>Properties</span>
// // // //             </button>

// // // //             <button
// // // //               type="button"
// // // //               onClick={() => {
// // // //                 setActiveTab("clients");
// // // //                 setSelectedPropertyId(null);
// // // //               }}
// // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // //                 activeTab === "clients"
// // // //                   ? "bg-[#1E40AF] text-white"
// // // //                   : "text-slate-300 hover:bg-slate-800"
// // // //               }`}
// // // //             >
// // // //               <Users className="w-4 h-4" />
// // // //               <span>Clients</span>
// // // //             </button>

// // // //             <button
// // // //               type="button"
// // // //               onClick={() => {
// // // //                 setActiveTab("settings");
// // // //                 setSelectedPropertyId(null);
// // // //               }}
// // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // //                 activeTab === "settings"
// // // //                   ? "bg-slate-700 text-white"
// // // //                   : "text-slate-300 hover:bg-slate-800"
// // // //               }`}
// // // //             >
// // // //               <Settings className="w-4 h-4" />
// // // //               <span>Settings</span>
// // // //             </button>
// // // //           </nav>
// // // //         </div>

// // // //         <button
// // // //           type="button"
// // // //           onClick={handleSignOut}
// // // //           className="mt-6 lg:mt-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-red-600 text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-white transition cursor-pointer"
// // // //         >
// // // //           <LogOut className="w-4 h-4" />
// // // //           <span>Sign Out</span>
// // // //         </button>
// // // //       </aside>

// // // //       {/* Main Content Offset for Fixed Sidebar */}
// // // //       <div className="lg:pl-64 min-h-screen flex flex-col">
// // // //         {/* Sticky Header */}
// // // //         <header className="sticky top-0 z-30 px-5 sm:px-8 pt-4 pb-3 bg-[#F8FAFC]/90 backdrop-blur-md">
// // // //           <div className="glass-panel rounded-3xl px-5 py-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
// // // //             <div>
// // // //               <p className="text-[11px] font-bold uppercase tracking-widest text-[#1E40AF]">
// // // //                 CHICO Technical Works Workspace
// // // //               </p>
// // // //               <h1 className="text-xl sm:text-2xl font-black uppercase tracking-tight capitalize mt-0.5">
// // // //                 {selectedProperty ? "Property Details" : activeTab}
// // // //               </h1>
// // // //             </div>

// // // //             <div className="flex items-center gap-3">
// // // //               {activeTab === "properties" && !selectedProperty && (
// // // //                 <>
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={() => refetch()}
// // // //                     disabled={isFetching}
// // // //                     className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
// // // //                     aria-label="Refresh properties"
// // // //                   >
// // // //                     <RefreshCw
// // // //                       className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
// // // //                     />
// // // //                   </button>
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={() => {
// // // //                       setActionError(null);
// // // //                       setShowCreateModal(true);
// // // //                     }}
// // // //                     className="px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
// // // //                   >
// // // //                     <Plus className="w-4 h-4" />
// // // //                     <span>Add Property</span>
// // // //                   </button>
// // // //                 </>
// // // //               )}
// // // //             </div>
// // // //           </div>
// // // //         </header>

// // // //         <main className="flex-1 px-5 sm:px-8 pb-8 pt-2 space-y-6">
// // // //           {combinedError && (
// // // //             <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
// // // //               {combinedError}
// // // //             </div>
// // // //           )}

// // // //           {actionSuccess && (
// // // //             <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
// // // //               <span>{actionSuccess}</span>
// // // //               <button
// // // //                 type="button"
// // // //                 onClick={() => setActionSuccess(null)}
// // // //                 className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
// // // //               >
// // // //                 <X className="w-4 h-4" />
// // // //               </button>
// // // //             </div>
// // // //           )}

// // // //           {/* PROPERTIES TAB */}
// // // //           {activeTab === "properties" && (
// // // //             <>
// // // //               {selectedProperty ? (
// // // //                 <div className="space-y-6">
// // // //                   <div className="flex flex-wrap items-center justify-between gap-3">
// // // //                     <button
// // // //                       type="button"
// // // //                       onClick={() => {
// // // //                         setSelectedPropertyId(null);
// // // //                         setIsEditing(false);
// // // //                       }}
// // // //                       className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-800 hover:bg-slate-50 cursor-pointer"
// // // //                     >
// // // //                       <ArrowLeft className="w-4 h-4" />
// // // //                       <span>Back to Properties</span>
// // // //                     </button>

// // // //                     <div className="flex items-center gap-2.5">
// // // //                       {!isEditing && (
// // // //                         <button
// // // //                           type="button"
// // // //                           onClick={startEditingCurrent}
// // // //                           className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // //                         >
// // // //                           <Pencil className="w-4 h-4" />
// // // //                           <span>Edit Property</span>
// // // //                         </button>
// // // //                       )}

// // // //                       <button
// // // //                         type="button"
// // // //                         disabled={deleteMutation.isPending}
// // // //                         onClick={() => deleteMutation.mutate(selectedProperty._id)}
// // // //                         className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
// // // //                       >
// // // //                         <Trash2 className="w-4 h-4" />
// // // //                         <span>
// // // //                           {deleteMutation.isPending ? "Deleting..." : "Delete"}
// // // //                         </span>
// // // //                       </button>
// // // //                     </div>
// // // //                   </div>

// // // //                   {/* Multi-Angle Gallery Viewer */}
// // // //                   <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
// // // //                     <div className="flex flex-wrap items-center justify-between gap-2">
// // // //                       <span className="text-xs font-black uppercase tracking-wider text-slate-800">
// // // //                         Angles ({selectedProperty.images.length}) • ID:{" "}
// // // //                         <span className="font-mono text-[#1E40AF]">
// // // //                           {selectedProperty._id}
// // // //                         </span>
// // // //                       </span>
// // // //                       {selectedProperty.images.length > 0 && (
// // // //                         <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
// // // //                           {ANGLE_HINTS[activeAngleIdx] ||
// // // //                             `Angle ${activeAngleIdx + 1}`}
// // // //                         </span>
// // // //                       )}
// // // //                     </div>

// // // //                     {selectedProperty.images.length > 0 ? (
// // // //                       <>
// // // //                         <div className="relative h-64 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-900">
// // // //                           <img
// // // //                             src={
// // // //                               selectedProperty.images[activeAngleIdx] ||
// // // //                               selectedProperty.images[0]
// // // //                             }
// // // //                             alt={`${selectedProperty.title} - ${
// // // //                               ANGLE_HINTS[activeAngleIdx] ||
// // // //                               `Angle ${activeAngleIdx + 1}`
// // // //                             }`}
// // // //                             className="w-full h-full object-cover"
// // // //                           />
// // // //                         </div>

// // // //                         {selectedProperty.images.length > 1 && (
// // // //                           <div className="flex gap-2.5 overflow-x-auto pb-1">
// // // //                             {selectedProperty.images.map((imgUrl, idx) => (
// // // //                               <button
// // // //                                 key={`${imgUrl}-${idx}`}
// // // //                                 type="button"
// // // //                                 onClick={() => setActiveAngleIdx(idx)}
// // // //                                 className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
// // // //                                   activeAngleIdx === idx
// // // //                                     ? "border-red-600 ring-2 ring-red-600/25"
// // // //                                     : "border-slate-200 opacity-70 hover:opacity-100"
// // // //                                 }`}
// // // //                               >
// // // //                                 <img
// // // //                                   src={imgUrl}
// // // //                                   alt={`${selectedProperty.title} view ${idx + 1}`}
// // // //                                   className="w-full h-full object-cover"
// // // //                                 />
// // // //                               </button>
// // // //                             ))}
// // // //                           </div>
// // // //                         )}
// // // //                       </>
// // // //                     ) : (
// // // //                       <div className="h-52 rounded-2xl bg-slate-100 flex items-center justify-center text-xs font-bold uppercase text-slate-400">
// // // //                         No images attached to this property
// // // //                       </div>
// // // //                     )}
// // // //                   </div>

// // // //                   {/* Details or Edit Form */}
// // // //                   {!isEditing ? (
// // // //                     <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
// // // //                       <div className="flex flex-wrap items-center gap-2">
// // // //                         <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E40AF] text-[10px] font-black uppercase tracking-wider">
// // // //                           {selectedProperty.category}
// // // //                         </span>
// // // //                         <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider">
// // // //                           {selectedProperty.status}
// // // //                         </span>
// // // //                       </div>

// // // //                       <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-900">
// // // //                         {selectedProperty.title}
// // // //                       </h2>

// // // //                       <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
// // // //                         <MapPin className="w-4 h-4 text-red-600" />
// // // //                         {selectedProperty.location}
// // // //                       </p>

// // // //                       {selectedProperty.specs && selectedProperty.specs.length > 0 && (
// // // //                         <div className="flex flex-wrap gap-2 pt-1">
// // // //                           {selectedProperty.specs.map((spec, idx) => (
// // // //                             <span
// // // //                               key={`${spec}-${idx}`}
// // // //                               className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold uppercase"
// // // //                             >
// // // //                               {spec}
// // // //                             </span>
// // // //                           ))}
// // // //                         </div>
// // // //                       )}

// // // //                       <p className="text-sm text-slate-600 leading-relaxed pt-2">
// // // //                         {selectedProperty.details}
// // // //                       </p>
// // // //                     </div>
// // // //                   ) : (
// // // //                     <form
// // // //                       onSubmit={handleUpdateSubmit}
// // // //                       className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4"
// // // //                     >
// // // //                       <div className="flex items-center justify-between">
// // // //                         <h3 className="text-lg font-black uppercase tracking-tight">
// // // //                           Edit Property Details
// // // //                         </h3>
// // // //                         <button
// // // //                           type="button"
// // // //                           onClick={() => setIsEditing(false)}
// // // //                           className="text-xs font-bold uppercase text-slate-500 hover:text-slate-900 cursor-pointer"
// // // //                         >
// // // //                           Cancel
// // // //                         </button>
// // // //                       </div>

// // // //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // //                         <div className="space-y-1">
// // // //                           <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                             Title
// // // //                           </label>
// // // //                           <input
// // // //                             type="text"
// // // //                             required
// // // //                             value={editTitle}
// // // //                             onChange={(e) => setEditTitle(e.target.value)}
// // // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                           />
// // // //                         </div>

// // // //                         <div className="space-y-1">
// // // //                           <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                             Location
// // // //                           </label>
// // // //                           <input
// // // //                             type="text"
// // // //                             required
// // // //                             value={editLocation}
// // // //                             onChange={(e) => setEditLocation(e.target.value)}
// // // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                           />
// // // //                         </div>
// // // //                       </div>

// // // //                       <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // //                         <div className="space-y-1">
// // // //                           <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                             Category
// // // //                           </label>
// // // //                           <input
// // // //                             type="text"
// // // //                             required
// // // //                             value={editCategory}
// // // //                             onChange={(e) => setEditCategory(e.target.value)}
// // // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                           />
// // // //                         </div>

// // // //                         <div className="space-y-1">
// // // //                           <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                             Status
// // // //                           </label>
// // // //                           <input
// // // //                             type="text"
// // // //                             required
// // // //                             value={editStatus}
// // // //                             onChange={(e) => setEditStatus(e.target.value)}
// // // //                             className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                           />
// // // //                         </div>
// // // //                       </div>

// // // //                       <div className="space-y-1">
// // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                           Specs (comma-separated)
// // // //                         </label>
// // // //                         <input
// // // //                           type="text"
// // // //                           value={editSpecsText}
// // // //                           onChange={(e) => setEditSpecsText(e.target.value)}
// // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                         />
// // // //                       </div>

// // // //                       <div className="space-y-1">
// // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                           Details
// // // //                         </label>
// // // //                         <textarea
// // // //                           rows={4}
// // // //                           required
// // // //                           value={editDetails}
// // // //                           onChange={(e) => setEditDetails(e.target.value)}
// // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                         />
// // // //                       </div>

// // // //                       {editExistingImages.length > 0 && (
// // // //                         <div className="space-y-1.5">
// // // //                           <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                             Current Images ({editExistingImages.length})
// // // //                           </label>
// // // //                           <div className="flex flex-wrap gap-2">
// // // //                             {editExistingImages.map((url, idx) => (
// // // //                               <span
// // // //                                 key={`${url}-${idx}`}
// // // //                                 className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
// // // //                               >
// // // //                                 <span>Angle {idx + 1}</span>
// // // //                                 <button
// // // //                                   type="button"
// // // //                                   onClick={() =>
// // // //                                     setEditExistingImages((prev) =>
// // // //                                       prev.filter((_, i) => i !== idx)
// // // //                                     )
// // // //                                   }
// // // //                                   className="text-red-600 hover:text-red-800 cursor-pointer"
// // // //                                   aria-label={`Remove angle ${idx + 1}`}
// // // //                                 >
// // // //                                   <X className="w-3.5 h-3.5" />
// // // //                                 </button>
// // // //                               </span>
// // // //                             ))}
// // // //                           </div>
// // // //                         </div>
// // // //                       )}

// // // //                       <div className="space-y-1.5">
// // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                           Add More Angle Images
// // // //                         </label>
// // // //                         <input
// // // //                           type="file"
// // // //                           accept="image/*"
// // // //                           multiple
// // // //                           onChange={(e) =>
// // // //                             setEditNewFiles(Array.from(e.target.files || []))
// // // //                           }
// // // //                           className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-bold hover:file:bg-red-600 cursor-pointer"
// // // //                         />
// // // //                       </div>

// // // //                       <div className="pt-2 flex justify-end">
// // // //                         <button
// // // //                           type="submit"
// // // //                           disabled={updateMutation.isPending}
// // // //                           className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // //                         >
// // // //                           <Check className="w-4 h-4" />
// // // //                           <span>
// // // //                             {updateMutation.isPending
// // // //                               ? "Saving..."
// // // //                               : "Save Changes"}
// // // //                           </span>
// // // //                         </button>
// // // //                       </div>
// // // //                     </form>
// // // //                   )}
// // // //                 </div>
// // // //               ) : isPending ? (
// // // //                 <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center gap-3">
// // // //                   <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
// // // //                   <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
// // // //                     Loading Properties...
// // // //                   </p>
// // // //                 </div>
// // // //               ) : properties.length === 0 ? (
// // // //                 <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
// // // //                   <p className="text-sm font-bold text-slate-600">
// // // //                     No properties found yet.
// // // //                   </p>
// // // //                   <button
// // // //                     type="button"
// // // //                     onClick={() => setShowCreateModal(true)}
// // // //                     className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
// // // //                   >
// // // //                     Create First Property
// // // //                   </button>
// // // //                 </div>
// // // //               ) : (
// // // //                 <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
// // // //                   {properties.map((item) => {
// // // //                     const cover = item.images?.[0];
// // // //                     const angleCount = item.images?.length || 0;
// // // //                     const isDeletingThis =
// // // //                       deleteMutation.isPending &&
// // // //                       deleteMutation.variables === item._id;

// // // //                     return (
// // // //                       <article
// // // //                         key={item._id}
// // // //                         onClick={() => openPropertyDetail(item)}
// // // //                         role="button"
// // // //                         tabIndex={0}
// // // //                         onKeyDown={(e) => {
// // // //                           if (e.key === "Enter" || e.key === " ") {
// // // //                             e.preventDefault();
// // // //                             openPropertyDetail(item);
// // // //                           }
// // // //                         }}
// // // //                         className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between hover:border-red-600/50 transition cursor-pointer"
// // // //                       >
// // // //                         <div>
// // // //                           <div className="relative h-48 w-full bg-slate-900">
// // // //                             {cover ? (
// // // //                               <img
// // // //                                 src={cover}
// // // //                                 alt={item.title}
// // // //                                 className="w-full h-full object-cover"
// // // //                               />
// // // //                             ) : (
// // // //                               <div className="w-full h-full flex items-center justify-center text-xs font-bold uppercase text-slate-400">
// // // //                                 No Image
// // // //                               </div>
// // // //                             )}

// // // //                             <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 text-[#1E40AF] text-[10px] font-black uppercase tracking-wider">
// // // //                               {item.category || "Engineering"}
// // // //                             </span>

// // // //                             <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/85 text-white text-[10px] font-bold flex items-center gap-1">
// // // //                               <Layers className="w-3 h-3 text-orange-400" />
// // // //                               {angleCount} {angleCount === 1 ? "Angle" : "Angles"}
// // // //                             </span>
// // // //                           </div>

// // // //                           <div className="p-5 space-y-2.5">
// // // //                             <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
// // // //                               {item.title}
// // // //                             </h3>
// // // //                             <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
// // // //                               <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
// // // //                               {item.location}
// // // //                             </p>
// // // //                             <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
// // // //                               {item.details}
// // // //                             </p>
// // // //                           </div>
// // // //                         </div>

// // // //                         <div
// // // //                           className="px-5 py-4 border-t border-slate-200/70 flex items-center justify-between"
// // // //                           onClick={(e) => e.stopPropagation()}
// // // //                         >
// // // //                           <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
// // // //                             {item.status || "Active"}
// // // //                           </span>

// // // //                           <button
// // // //                             type="button"
// // // //                             disabled={isDeletingThis}
// // // //                             onClick={() => deleteMutation.mutate(item._id)}
// // // //                             className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition cursor-pointer"
// // // //                           >
// // // //                             <Trash2 className="w-3.5 h-3.5" />
// // // //                             <span>
// // // //                               {isDeletingThis ? "Deleting..." : "Delete"}
// // // //                             </span>
// // // //                           </button>
// // // //                         </div>
// // // //                       </article>
// // // //                     );
// // // //                   })}
// // // //                 </div>
// // // //               )}
// // // //             </>
// // // //           )}

// // // //           {/* CLIENTS TAB */}
// // // //           {activeTab === "clients" && (
// // // //             <div className="space-y-6">
// // // //               <form
// // // //                 onSubmit={handleAddClient}
// // // //                 className="glass-panel rounded-3xl p-6 grid grid-cols-1 md:grid-cols-4 gap-3"
// // // //               >
// // // //                 <input
// // // //                   type="text"
// // // //                   required
// // // //                   value={newClientName}
// // // //                   onChange={(e) => setNewClientName(e.target.value)}
// // // //                   placeholder="Client Name"
// // // //                   className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                 />
// // // //                 <input
// // // //                   type="text"
// // // //                   required
// // // //                   value={newClientLocation}
// // // //                   onChange={(e) => setNewClientLocation(e.target.value)}
// // // //                   placeholder="Location (e.g. Apapa, Lagos)"
// // // //                   className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                 />
// // // //                 <input
// // // //                   type="text"
// // // //                   value={newClientSector}
// // // //                   onChange={(e) => setNewClientSector(e.target.value)}
// // // //                   placeholder="Sector (optional)"
// // // //                   className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                 />
// // // //                 <button
// // // //                   type="submit"
// // // //                   className="px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // //                 >
// // // //                   Add Client
// // // //                 </button>
// // // //               </form>

// // // //               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // //                 {clients.map((client) => (
// // // //                   <div
// // // //                     key={client.id}
// // // //                     className="glass-panel rounded-2xl p-5 flex items-center justify-between"
// // // //                   >
// // // //                     <div>
// // // //                       <h3 className="font-black text-slate-900">{client.name}</h3>
// // // //                       <p className="text-xs font-semibold text-slate-500 uppercase mt-0.5">
// // // //                         {client.location} • {client.sector}
// // // //                       </p>
// // // //                     </div>
// // // //                     <button
// // // //                       type="button"
// // // //                       onClick={() =>
// // // //                         setClients((prev) =>
// // // //                           prev.filter((c) => c.id !== client.id)
// // // //                         )
// // // //                       }
// // // //                       className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
// // // //                       aria-label={`Remove ${client.name}`}
// // // //                     >
// // // //                       <Trash2 className="w-4 h-4" />
// // // //                     </button>
// // // //                   </div>
// // // //                 ))}
// // // //               </div>
// // // //             </div>
// // // //           )}

// // // //           {/* SETTINGS TAB */}
// // // //           {activeTab === "settings" && (
// // // //             <div className="glass-panel rounded-3xl p-6 space-y-5 max-w-2xl">
// // // //               <div>
// // // //                 <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
// // // //                   API & Subdomain Configuration
// // // //                 </h3>
// // // //                 <p className="text-xs text-slate-500 mt-1">
// // // //                   Target domain:{" "}
// // // //                   <span className="font-bold">
// // // //                     admin.chicotechnicalworks.com
// // // //                   </span>
// // // //                 </p>
// // // //               </div>

// // // //               <div className="space-y-1.5">
// // // //                 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // //                   Active Backend API URL
// // // //                 </label>
// // // //                 <input
// // // //                   type="text"
// // // //                   readOnly
// // // //                   value={apiUrlDisplay}
// // // //                   className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700"
// // // //                 />
// // // //               </div>

// // // //               <div className="space-y-1.5">
// // // //                 <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // //                   Multi-Angle Upload Order
// // // //                 </label>
// // // //                 <div className="flex flex-wrap gap-2">
// // // //                   {ANGLE_HINTS.map((label, idx) => (
// // // //                     <span
// // // //                       key={label}
// // // //                       className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700"
// // // //                     >
// // // //                       0{idx + 1}. {label}
// // // //                     </span>
// // // //                   ))}
// // // //                 </div>
// // // //               </div>
// // // //             </div>
// // // //           )}
// // // //         </main>
// // // //       </div>

// // // //       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
// // // //       {showCreateModal && (
// // // //         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
// // // //           <div
// // // //             className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
// // // //             onClick={() => setShowCreateModal(false)}
// // // //           />
// // // //           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
// // // //             <div className="flex items-center justify-between">
// // // //               <h2 className="text-xl font-black uppercase tracking-tight">
// // // //                 New Property / Project
// // // //               </h2>
// // // //               <button
// // // //                 type="button"
// // // //                 onClick={() => setShowCreateModal(false)}
// // // //                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
// // // //               >
// // // //                 <X className="w-4 h-4" />
// // // //               </button>
// // // //             </div>

// // // //             <form onSubmit={handleCreateSubmit} className="space-y-4">
// // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // //                 <div className="space-y-1">
// // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                     Title
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     required
// // // //                     value={title}
// // // //                     onChange={(e) => setTitle(e.target.value)}
// // // //                     placeholder="Steel Platform Installation"
// // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                   />
// // // //                 </div>

// // // //                 <div className="space-y-1">
// // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                     Location
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     required
// // // //                     value={location}
// // // //                     onChange={(e) => setLocation(e.target.value)}
// // // //                     placeholder="Apapa, Lagos"
// // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                   />
// // // //                 </div>
// // // //               </div>

// // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // //                 <div className="space-y-1">
// // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                     Category
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     required
// // // //                     value={category}
// // // //                     onChange={(e) => setCategory(e.target.value)}
// // // //                     placeholder="Fabrication"
// // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                   />
// // // //                 </div>

// // // //                 <div className="space-y-1">
// // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                     Status
// // // //                   </label>
// // // //                   <input
// // // //                     type="text"
// // // //                     required
// // // //                     value={status}
// // // //                     onChange={(e) => setStatus(e.target.value)}
// // // //                     placeholder="Completed"
// // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                   />
// // // //                 </div>
// // // //               </div>

// // // //               <div className="space-y-1">
// // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                   Specs (comma-separated)
// // // //                 </label>
// // // //                 <input
// // // //                   type="text"
// // // //                   value={specsText}
// // // //                   onChange={(e) => setSpecsText(e.target.value)}
// // // //                   placeholder="Steel, Welding, HSSE"
// // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                 />
// // // //               </div>

// // // //               <div className="space-y-1">
// // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                   Details
// // // //                 </label>
// // // //                 <textarea
// // // //                   rows={3}
// // // //                   required
// // // //                   value={details}
// // // //                   onChange={(e) => setDetails(e.target.value)}
// // // //                   placeholder="Project scope, structural notes, and site overview..."
// // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // //                 />
// // // //               </div>

// // // //               <div className="space-y-1.5">
// // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // //                   Project Images (Select Front, Side, Back, Top angles)
// // // //                 </label>
// // // //                 <input
// // // //                   type="file"
// // // //                   accept="image/*"
// // // //                   multiple
// // // //                   onChange={(e) =>
// // // //                     setSelectedFiles(Array.from(e.target.files || []))
// // // //                   }
// // // //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-bold hover:file:bg-red-600 cursor-pointer"
// // // //                 />
// // // //                 {selectedFiles.length > 0 && (
// // // //                   <p className="text-xs font-semibold text-[#1E40AF]">
// // // //                     {selectedFiles.length} file(s) selected:{" "}
// // // //                     {selectedFiles.map((f) => f.name).join(", ")}
// // // //                   </p>
// // // //                 )}
// // // //               </div>

// // // //               <div className="pt-2 flex justify-end gap-3">
// // // //                 <button
// // // //                   type="button"
// // // //                   onClick={() => setShowCreateModal(false)}
// // // //                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-bold uppercase text-slate-700 cursor-pointer"
// // // //                 >
// // // //                   Cancel
// // // //                 </button>
// // // //                 <button
// // // //                   type="submit"
// // // //                   disabled={createMutation.isPending}
// // // //                   className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // //                 >
// // // //                   {createMutation.isPending ? "Uploading..." : "Save Property"}
// // // //                 </button>
// // // //               </div>
// // // //             </form>
// // // //           </div>
// // // //         </div>
// // // //       )}
// // // //     </div>
// // // //   );
// // // // }

// // // // // import { useEffect, useState, type FormEvent } from "react";
// // // // // import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// // // // // import {
// // // // //   Building2,
// // // // //   Users,
// // // // //   Settings,
// // // // //   Plus,
// // // // //   Trash2,
// // // // //   LogOut,
// // // // //   MapPin,
// // // // //   Layers,
// // // // //   Loader2,
// // // // //   X,
// // // // //   RefreshCw,
// // // // //   ArrowLeft,
// // // // //   Pencil,
// // // // //   Check,
// // // // // } from "lucide-react";
// // // // // import {
// // // // //   createProperty,
// // // // //   deleteProperty,
// // // // //   fetchProperties,
// // // // //   getApiBaseUrl,
// // // // //   setAuthToken,
// // // // //   updateProperty,
// // // // //   type ClientRecord,
// // // // //   type PropertyRecord,
// // // // // } from "../lib/adminApi";

// // // // // type NavTab = "properties" | "clients" | "settings";

// // // // // const ANGLE_HINTS = [
// // // // //   "Front View",
// // // // //   "Side View",
// // // // //   "Back View",
// // // // //   "Top View",
// // // // //   "Detail View",
// // // // // ];

// // // // // const INITIAL_CLIENTS: ClientRecord[] = [
// // // // //   {
// // // // //     id: "1",
// // // // //     name: "Crown Flour Mills",
// // // // //     location: "Apapa, Lagos",
// // // // //     sector: "Milling & Food Processing",
// // // // //   },
// // // // //   {
// // // // //     id: "2",
// // // // //     name: "Bajaj Steel",
// // // // //     location: "Ghana",
// // // // //     sector: "Steel & Industrial Fabrication",
// // // // //   },
// // // // //   {
// // // // //     id: "3",
// // // // //     name: "BUA Flour Mills",
// // // // //     location: "Apapa, Lagos",
// // // // //     sector: "Milling & Industrial Systems",
// // // // //   },
// // // // //   {
// // // // //     id: "4",
// // // // //     name: "Olam Agri",
// // // // //     location: "Ghana",
// // // // //     sector: "Agri-Industrial Operations",
// // // // //   },
// // // // // ];

// // // // // interface AdminDashboardProps {
// // // // //   onLogout: () => void;
// // // // // }

// // // // // export function AdminDashboard({ onLogout }: AdminDashboardProps) {
// // // // //   const queryClient = useQueryClient();
// // // // //   const [activeTab, setActiveTab] = useState<NavTab>("properties");
// // // // //   const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(
// // // // //     null
// // // // //   );
// // // // //   const [activeAngleIdx, setActiveAngleIdx] = useState(0);
// // // // //   const [isEditing, setIsEditing] = useState(false);

// // // // //   const [showCreateModal, setShowCreateModal] = useState(false);
// // // // //   const [actionError, setActionError] = useState<string | null>(null);
// // // // //   const [actionSuccess, setActionSuccess] = useState<string | null>(null);

// // // // //   // Create form state
// // // // //   const [title, setTitle] = useState("");
// // // // //   const [location, setLocation] = useState("");
// // // // //   const [category, setCategory] = useState("Fabrication");
// // // // //   const [status, setStatus] = useState("Completed");
// // // // //   const [specsText, setSpecsText] = useState("");
// // // // //   const [details, setDetails] = useState("");
// // // // //   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

// // // // //   // Edit form state for selected property
// // // // //   const [editTitle, setEditTitle] = useState("");
// // // // //   const [editLocation, setEditLocation] = useState("");
// // // // //   const [editCategory, setEditCategory] = useState("");
// // // // //   const [editStatus, setEditStatus] = useState("");
// // // // //   const [editSpecsText, setEditSpecsText] = useState("");
// // // // //   const [editDetails, setEditDetails] = useState("");
// // // // //   const [editExistingImages, setEditExistingImages] = useState<string[]>([]);
// // // // //   const [editNewFiles, setEditNewFiles] = useState<File[]>([]);

// // // // //   // Clients & settings state
// // // // //   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
// // // // //   const [newClientName, setNewClientName] = useState("");
// // // // //   const [newClientLocation, setNewClientLocation] = useState("");
// // // // //   const [newClientSector, setNewClientSector] = useState("");
// // // // //   const apiUrlDisplay = getApiBaseUrl();

// // // // //   const {
// // // // //     data: properties = [],
// // // // //     isPending,
// // // // //     isFetching,
// // // // //     isError,
// // // // //     error,
// // // // //     refetch,
// // // // //   } = useQuery<PropertyRecord[]>({
// // // // //     queryKey: ["projects"],
// // // // //     queryFn: fetchProperties,
// // // // //   });

// // // // //   const selectedProperty =
// // // // //     properties.find((p) => p._id === selectedPropertyId) || null;

// // // // //   useEffect(() => {
// // // // //     if (selectedPropertyId) {
// // // // //       window.location.hash = `property-${selectedPropertyId}`;
// // // // //     } else if (window.location.hash.startsWith("#property-")) {
// // // // //       window.history.replaceState(
// // // // //         null,
// // // // //         "",
// // // // //         window.location.pathname + window.location.search
// // // // //       );
// // // // //     }
// // // // //   }, [selectedPropertyId]);

// // // // //   function openPropertyDetail(item: PropertyRecord) {
// // // // //     setActionError(null);
// // // // //     setActionSuccess(null);
// // // // //     setSelectedPropertyId(item._id);
// // // // //     setActiveAngleIdx(0);
// // // // //     setIsEditing(false);
// // // // //     setEditTitle(item.title);
// // // // //     setEditLocation(item.location);
// // // // //     setEditCategory(item.category);
// // // // //     setEditStatus(item.status);
// // // // //     setEditSpecsText((item.specs || []).join(", "));
// // // // //     setEditDetails(item.details);
// // // // //     setEditExistingImages(item.images || []);
// // // // //     setEditNewFiles([]);
// // // // //   }

// // // // //   function startEditingCurrent() {
// // // // //     if (!selectedProperty) return;
// // // // //     setEditTitle(selectedProperty.title);
// // // // //     setEditLocation(selectedProperty.location);
// // // // //     setEditCategory(selectedProperty.category);
// // // // //     setEditStatus(selectedProperty.status);
// // // // //     setEditSpecsText((selectedProperty.specs || []).join(", "));
// // // // //     setEditDetails(selectedProperty.details);
// // // // //     setEditExistingImages(selectedProperty.images || []);
// // // // //     setEditNewFiles([]);
// // // // //     setIsEditing(true);
// // // // //   }

// // // // //   const createMutation = useMutation({
// // // // //     mutationFn: createProperty,
// // // // //     onSuccess: async () => {
// // // // //       setActionError(null);
// // // // //       setActionSuccess("Property created.");
// // // // //       setTitle("");
// // // // //       setLocation("");
// // // // //       setCategory("Fabrication");
// // // // //       setStatus("Completed");
// // // // //       setSpecsText("");
// // // // //       setDetails("");
// // // // //       setSelectedFiles([]);
// // // // //       setShowCreateModal(false);
// // // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // // //     },
// // // // //     onError: (err: unknown) => {
// // // // //       setActionError(
// // // // //         err instanceof Error ? err.message : "Error creating property."
// // // // //       );
// // // // //     },
// // // // //   });

// // // // //   const updateMutation = useMutation({
// // // // //     mutationFn: updateProperty,
// // // // //     onSuccess: async () => {
// // // // //       setActionError(null);
// // // // //       setActionSuccess("Property changes saved.");
// // // // //       setIsEditing(false);
// // // // //       setEditNewFiles([]);
// // // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // // //     },
// // // // //     onError: (err: unknown) => {
// // // // //       setActionError(
// // // // //         err instanceof Error ? err.message : "Failed to save property changes."
// // // // //       );
// // // // //     },
// // // // //   });

// // // // //   const deleteMutation = useMutation({
// // // // //     mutationFn: deleteProperty,
// // // // //     onSuccess: async (_data, deletedId) => {
// // // // //       setActionError(null);
// // // // //       setActionSuccess("Property deleted.");
// // // // //       if (selectedPropertyId === deletedId) {
// // // // //         setSelectedPropertyId(null);
// // // // //       }
// // // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // // //     },
// // // // //     onError: (err: unknown) => {
// // // // //       setActionError(
// // // // //         err instanceof Error ? err.message : "Failed to delete property."
// // // // //       );
// // // // //     },
// // // // //   });

// // // // //   function handleCreateSubmit(e: FormEvent) {
// // // // //     e.preventDefault();
// // // // //     setActionError(null);
// // // // //     const specs = specsText
// // // // //       .split(",")
// // // // //       .map((s) => s.trim())
// // // // //       .filter(Boolean);

// // // // //     createMutation.mutate({
// // // // //       title,
// // // // //       location,
// // // // //       category,
// // // // //       status,
// // // // //       details,
// // // // //       specs,
// // // // //       images: selectedFiles,
// // // // //     });
// // // // //   }

// // // // //   function handleUpdateSubmit(e: FormEvent) {
// // // // //     e.preventDefault();
// // // // //     if (!selectedProperty) return;
// // // // //     setActionError(null);

// // // // //     const specs = editSpecsText
// // // // //       .split(",")
// // // // //       .map((s) => s.trim())
// // // // //       .filter(Boolean);

// // // // //     updateMutation.mutate({
// // // // //       id: selectedProperty._id,
// // // // //       title: editTitle,
// // // // //       location: editLocation,
// // // // //       category: editCategory,
// // // // //       status: editStatus,
// // // // //       details: editDetails,
// // // // //       specs,
// // // // //       existingImages: editExistingImages,
// // // // //       newImages: editNewFiles,
// // // // //     });
// // // // //   }

// // // // //   function handleAddClient(e: FormEvent) {
// // // // //     e.preventDefault();
// // // // //     if (!newClientName.trim() || !newClientLocation.trim()) return;
// // // // //     setClients((prev) => [
// // // // //       ...prev,
// // // // //       {
// // // // //         id: String(Date.now()),
// // // // //         name: newClientName.trim(),
// // // // //         location: newClientLocation.trim(),
// // // // //         sector: newClientSector.trim() || "Industrial Engineering",
// // // // //       },
// // // // //     ]);
// // // // //     setNewClientName("");
// // // // //     setNewClientLocation("");
// // // // //     setNewClientSector("");
// // // // //   }

// // // // //   function handleSignOut() {
// // // // //     setAuthToken(null);
// // // // //     onLogout();
// // // // //   }

// // // // //   const combinedError =
// // // // //     actionError ||
// // // // //     (isError
// // // // //       ? error instanceof Error
// // // // //         ? error.message
// // // // //         : "Could not load properties."
// // // // //       : null);

// // // // //   return (
// // // // //     <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900">
// // // // //       {/* Sidebar */}
// // // // //       <aside className="w-full lg:w-64 glass-dark text-white p-5 flex flex-col justify-between shrink-0">
// // // // //         <div className="space-y-8">
// // // // //           <div className="flex items-center justify-between lg:block">
// // // // //             <div>
// // // // //               <span className="inline-block px-2 py-0.5 rounded bg-red-600 text-[10px] font-black uppercase tracking-widest">
// // // // //                 Admin
// // // // //               </span>
// // // // //               <h2 className="text-lg font-black uppercase tracking-tight mt-1.5">
// // // // //                 CHICO Technical<span className="text-orange-500">.</span>
// // // // //               </h2>
// // // // //             </div>
// // // // //           </div>

// // // // //           <nav className="flex lg:flex-col gap-2 overflow-x-auto">
// // // // //             <button
// // // // //               type="button"
// // // // //               onClick={() => {
// // // // //                 setActiveTab("properties");
// // // // //                 setSelectedPropertyId(null);
// // // // //               }}
// // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // //                 activeTab === "properties"
// // // // //                   ? "bg-red-600 text-white"
// // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // //               }`}
// // // // //             >
// // // // //               <Building2 className="w-4 h-4" />
// // // // //               <span>Properties</span>
// // // // //             </button>

// // // // //             <button
// // // // //               type="button"
// // // // //               onClick={() => {
// // // // //                 setActiveTab("clients");
// // // // //                 setSelectedPropertyId(null);
// // // // //               }}
// // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // //                 activeTab === "clients"
// // // // //                   ? "bg-[#1E40AF] text-white"
// // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // //               }`}
// // // // //             >
// // // // //               <Users className="w-4 h-4" />
// // // // //               <span>Clients</span>
// // // // //             </button>

// // // // //             <button
// // // // //               type="button"
// // // // //               onClick={() => {
// // // // //                 setActiveTab("settings");
// // // // //                 setSelectedPropertyId(null);
// // // // //               }}
// // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // //                 activeTab === "settings"
// // // // //                   ? "bg-slate-700 text-white"
// // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // //               }`}
// // // // //             >
// // // // //               <Settings className="w-4 h-4" />
// // // // //               <span>Settings</span>
// // // // //             </button>
// // // // //           </nav>
// // // // //         </div>

// // // // //         <button
// // // // //           type="button"
// // // // //           onClick={handleSignOut}
// // // // //           className="mt-6 lg:mt-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-red-600 text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-white transition cursor-pointer"
// // // // //         >
// // // // //           <LogOut className="w-4 h-4" />
// // // // //           <span>Sign Out</span>
// // // // //         </button>
// // // // //       </aside>

// // // // //       {/* Main Content */}
// // // // //       <main className="flex-1 p-5 sm:p-8 space-y-6">
// // // // //         <header className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
// // // // //           <div>
// // // // //             <p className="text-[11px] font-bold uppercase tracking-widest text-[#1E40AF]">
// // // // //               CHICO Technical Works Workspace
// // // // //             </p>
// // // // //             <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight capitalize mt-0.5">
// // // // //               {selectedProperty ? "Property Details" : activeTab}
// // // // //             </h1>
// // // // //           </div>

// // // // //           <div className="flex items-center gap-3">
// // // // //             {activeTab === "properties" && !selectedProperty && (
// // // // //               <>
// // // // //                 <button
// // // // //                   type="button"
// // // // //                   onClick={() => refetch()}
// // // // //                   disabled={isFetching}
// // // // //                   className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
// // // // //                   aria-label="Refresh properties"
// // // // //                 >
// // // // //                   <RefreshCw
// // // // //                     className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
// // // // //                   />
// // // // //                 </button>
// // // // //                 <button
// // // // //                   type="button"
// // // // //                   onClick={() => {
// // // // //                     setActionError(null);
// // // // //                     setShowCreateModal(true);
// // // // //                   }}
// // // // //                   className="px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
// // // // //                 >
// // // // //                   <Plus className="w-4 h-4" />
// // // // //                   <span>Add Property</span>
// // // // //                 </button>
// // // // //               </>
// // // // //             )}
// // // // //           </div>
// // // // //         </header>

// // // // //         {combinedError && (
// // // // //           <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
// // // // //             {combinedError}
// // // // //           </div>
// // // // //         )}

// // // // //         {actionSuccess && (
// // // // //           <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center justify-between">
// // // // //             <span>{actionSuccess}</span>
// // // // //             <button
// // // // //               type="button"
// // // // //               onClick={() => setActionSuccess(null)}
// // // // //               className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
// // // // //             >
// // // // //               <X className="w-4 h-4" />
// // // // //             </button>
// // // // //           </div>
// // // // //         )}

// // // // //         {/* PROPERTIES TAB */}
// // // // //         {activeTab === "properties" && (
// // // // //           <>
// // // // //             {selectedProperty ? (
// // // // //               /* PROPERTY DETAIL & EDIT VIEW FOR SELECTED ID */
// // // // //               <div className="space-y-6">
// // // // //                 <div className="flex flex-wrap items-center justify-between gap-3">
// // // // //                   <button
// // // // //                     type="button"
// // // // //                     onClick={() => {
// // // // //                       setSelectedPropertyId(null);
// // // // //                       setIsEditing(false);
// // // // //                     }}
// // // // //                     className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-800 hover:bg-slate-50 cursor-pointer"
// // // // //                   >
// // // // //                     <ArrowLeft className="w-4 h-4" />
// // // // //                     <span>Back to Properties</span>
// // // // //                   </button>

// // // // //                   <div className="flex items-center gap-2.5">
// // // // //                     {!isEditing && (
// // // // //                       <button
// // // // //                         type="button"
// // // // //                         onClick={startEditingCurrent}
// // // // //                         className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // //                       >
// // // // //                         <Pencil className="w-4 h-4" />
// // // // //                         <span>Edit Property</span>
// // // // //                       </button>
// // // // //                     )}

// // // // //                     <button
// // // // //                       type="button"
// // // // //                       disabled={deleteMutation.isPending}
// // // // //                       onClick={() => deleteMutation.mutate(selectedProperty._id)}
// // // // //                       className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold uppercase tracking-wider transition cursor-pointer"
// // // // //                     >
// // // // //                       <Trash2 className="w-4 h-4" />
// // // // //                       <span>
// // // // //                         {deleteMutation.isPending ? "Deleting..." : "Delete"}
// // // // //                       </span>
// // // // //                     </button>
// // // // //                   </div>
// // // // //                 </div>

// // // // //                 {/* Multi-Angle Gallery Viewer */}
// // // // //                 <div className="glass-panel rounded-3xl p-5 sm:p-6 space-y-4">
// // // // //                   <div className="flex flex-wrap items-center justify-between gap-2">
// // // // //                     <span className="text-xs font-black uppercase tracking-wider text-slate-800">
// // // // //                       Angles ({selectedProperty.images.length}) • ID:{" "}
// // // // //                       <span className="font-mono text-[#1E40AF]">
// // // // //                         {selectedProperty._id}
// // // // //                       </span>
// // // // //                     </span>
// // // // //                     {selectedProperty.images.length > 0 && (
// // // // //                       <span className="px-3 py-1 rounded-full bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider">
// // // // //                         {ANGLE_HINTS[activeAngleIdx] ||
// // // // //                           `Angle ${activeAngleIdx + 1}`}
// // // // //                       </span>
// // // // //                     )}
// // // // //                   </div>

// // // // //                   {selectedProperty.images.length > 0 ? (
// // // // //                     <>
// // // // //                       <div className="relative h-64 sm:h-96 w-full rounded-2xl overflow-hidden bg-slate-900">
// // // // //                         <img
// // // // //                           src={
// // // // //                             selectedProperty.images[activeAngleIdx] ||
// // // // //                             selectedProperty.images[0]
// // // // //                           }
// // // // //                           alt={`${selectedProperty.title} - ${
// // // // //                             ANGLE_HINTS[activeAngleIdx] ||
// // // // //                             `Angle ${activeAngleIdx + 1}`
// // // // //                           }`}
// // // // //                           className="w-full h-full object-cover"
// // // // //                         />
// // // // //                       </div>

// // // // //                       {selectedProperty.images.length > 1 && (
// // // // //                         <div className="flex gap-2.5 overflow-x-auto pb-1">
// // // // //                           {selectedProperty.images.map((imgUrl, idx) => (
// // // // //                             <button
// // // // //                               key={`${imgUrl}-${idx}`}
// // // // //                               type="button"
// // // // //                               onClick={() => setActiveAngleIdx(idx)}
// // // // //                               className={`relative w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition cursor-pointer ${
// // // // //                                 activeAngleIdx === idx
// // // // //                                   ? "border-red-600 ring-2 ring-red-600/25"
// // // // //                                   : "border-slate-200 opacity-70 hover:opacity-100"
// // // // //                               }`}
// // // // //                             >
// // // // //                               <img
// // // // //                                 src={imgUrl}
// // // // //                                 alt={`${selectedProperty.title} view ${idx + 1}`}
// // // // //                                 className="w-full h-full object-cover"
// // // // //                               />
// // // // //                             </button>
// // // // //                           ))}
// // // // //                         </div>
// // // // //                       )}
// // // // //                     </>
// // // // //                   ) : (
// // // // //                     <div className="h-52 rounded-2xl bg-slate-100 flex items-center justify-center text-xs font-bold uppercase text-slate-400">
// // // // //                       No images attached to this property
// // // // //                     </div>
// // // // //                   )}
// // // // //                 </div>

// // // // //                 {/* Details or Edit Form */}
// // // // //                 {!isEditing ? (
// // // // //                   <div className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4">
// // // // //                     <div className="flex flex-wrap items-center gap-2">
// // // // //                       <span className="px-3 py-1 rounded-full bg-blue-50 text-[#1E40AF] text-[10px] font-black uppercase tracking-wider">
// // // // //                         {selectedProperty.category}
// // // // //                       </span>
// // // // //                       <span className="px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-[10px] font-black uppercase tracking-wider">
// // // // //                         {selectedProperty.status}
// // // // //                       </span>
// // // // //                     </div>

// // // // //                     <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-slate-900">
// // // // //                       {selectedProperty.title}
// // // // //                     </h2>

// // // // //                     <p className="flex items-center gap-1.5 text-xs font-bold uppercase text-slate-500">
// // // // //                       <MapPin className="w-4 h-4 text-red-600" />
// // // // //                       {selectedProperty.location}
// // // // //                     </p>

// // // // //                     {selectedProperty.specs && selectedProperty.specs.length > 0 && (
// // // // //                       <div className="flex flex-wrap gap-2 pt-1">
// // // // //                         {selectedProperty.specs.map((spec, idx) => (
// // // // //                           <span
// // // // //                             key={`${spec}-${idx}`}
// // // // //                             className="px-3 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-bold uppercase"
// // // // //                           >
// // // // //                             {spec}
// // // // //                           </span>
// // // // //                         ))}
// // // // //                       </div>
// // // // //                     )}

// // // // //                     <p className="text-sm text-slate-600 leading-relaxed pt-2">
// // // // //                       {selectedProperty.details}
// // // // //                     </p>
// // // // //                   </div>
// // // // //                 ) : (
// // // // //                   <form
// // // // //                     onSubmit={handleUpdateSubmit}
// // // // //                     className="glass-panel rounded-3xl p-6 sm:p-8 space-y-4"
// // // // //                   >
// // // // //                     <div className="flex items-center justify-between">
// // // // //                       <h3 className="text-lg font-black uppercase tracking-tight">
// // // // //                         Edit Property Details
// // // // //                       </h3>
// // // // //                       <button
// // // // //                         type="button"
// // // // //                         onClick={() => setIsEditing(false)}
// // // // //                         className="text-xs font-bold uppercase text-slate-500 hover:text-slate-900 cursor-pointer"
// // // // //                       >
// // // // //                         Cancel
// // // // //                       </button>
// // // // //                     </div>

// // // // //                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // //                       <div className="space-y-1">
// // // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                           Title
// // // // //                         </label>
// // // // //                         <input
// // // // //                           type="text"
// // // // //                           required
// // // // //                           value={editTitle}
// // // // //                           onChange={(e) => setEditTitle(e.target.value)}
// // // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                         />
// // // // //                       </div>

// // // // //                       <div className="space-y-1">
// // // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                           Location
// // // // //                         </label>
// // // // //                         <input
// // // // //                           type="text"
// // // // //                           required
// // // // //                           value={editLocation}
// // // // //                           onChange={(e) => setEditLocation(e.target.value)}
// // // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                         />
// // // // //                       </div>
// // // // //                     </div>

// // // // //                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // //                       <div className="space-y-1">
// // // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                           Category
// // // // //                         </label>
// // // // //                         <input
// // // // //                           type="text"
// // // // //                           required
// // // // //                           value={editCategory}
// // // // //                           onChange={(e) => setEditCategory(e.target.value)}
// // // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                         />
// // // // //                       </div>

// // // // //                       <div className="space-y-1">
// // // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                           Status
// // // // //                         </label>
// // // // //                         <input
// // // // //                           type="text"
// // // // //                           required
// // // // //                           value={editStatus}
// // // // //                           onChange={(e) => setEditStatus(e.target.value)}
// // // // //                           className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                         />
// // // // //                       </div>
// // // // //                     </div>

// // // // //                     <div className="space-y-1">
// // // // //                       <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                         Specs (comma-separated)
// // // // //                       </label>
// // // // //                       <input
// // // // //                         type="text"
// // // // //                         value={editSpecsText}
// // // // //                         onChange={(e) => setEditSpecsText(e.target.value)}
// // // // //                         className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                       />
// // // // //                     </div>

// // // // //                     <div className="space-y-1">
// // // // //                       <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                         Details
// // // // //                       </label>
// // // // //                       <textarea
// // // // //                         rows={4}
// // // // //                         required
// // // // //                         value={editDetails}
// // // // //                         onChange={(e) => setEditDetails(e.target.value)}
// // // // //                         className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                       />
// // // // //                     </div>

// // // // //                     {editExistingImages.length > 0 && (
// // // // //                       <div className="space-y-1.5">
// // // // //                         <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                           Current Images ({editExistingImages.length})
// // // // //                         </label>
// // // // //                         <div className="flex flex-wrap gap-2">
// // // // //                           {editExistingImages.map((url, idx) => (
// // // // //                             <span
// // // // //                               key={`${url}-${idx}`}
// // // // //                               className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-semibold text-slate-700"
// // // // //                             >
// // // // //                               <span>Angle {idx + 1}</span>
// // // // //                               <button
// // // // //                                 type="button"
// // // // //                                 onClick={() =>
// // // // //                                   setEditExistingImages((prev) =>
// // // // //                                     prev.filter((_, i) => i !== idx)
// // // // //                                   )
// // // // //                                 }
// // // // //                                 className="text-red-600 hover:text-red-800 cursor-pointer"
// // // // //                                 aria-label={`Remove angle ${idx + 1}`}
// // // // //                               >
// // // // //                                 <X className="w-3.5 h-3.5" />
// // // // //                               </button>
// // // // //                             </span>
// // // // //                           ))}
// // // // //                         </div>
// // // // //                       </div>
// // // // //                     )}

// // // // //                     <div className="space-y-1.5">
// // // // //                       <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                         Add More Angle Images
// // // // //                       </label>
// // // // //                       <input
// // // // //                         type="file"
// // // // //                         accept="image/*"
// // // // //                         multiple
// // // // //                         onChange={(e) =>
// // // // //                           setEditNewFiles(Array.from(e.target.files || []))
// // // // //                         }
// // // // //                         className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-bold hover:file:bg-red-600 cursor-pointer"
// // // // //                       />
// // // // //                     </div>

// // // // //                     <div className="pt-2 flex justify-end">
// // // // //                       <button
// // // // //                         type="submit"
// // // // //                         disabled={updateMutation.isPending}
// // // // //                         className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // //                       >
// // // // //                         <Check className="w-4 h-4" />
// // // // //                         <span>
// // // // //                           {updateMutation.isPending
// // // // //                             ? "Saving..."
// // // // //                             : "Save Changes"}
// // // // //                         </span>
// // // // //                       </button>
// // // // //                     </div>
// // // // //                   </form>
// // // // //                 )}
// // // // //               </div>
// // // // //             ) : isPending ? (
// // // // //               <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center gap-3">
// // // // //                 <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
// // // // //                 <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
// // // // //                   Loading Properties...
// // // // //                 </p>
// // // // //               </div>
// // // // //             ) : properties.length === 0 ? (
// // // // //               <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
// // // // //                 <p className="text-sm font-bold text-slate-600">
// // // // //                   No properties found yet.
// // // // //                 </p>
// // // // //                 <button
// // // // //                   type="button"
// // // // //                   onClick={() => setShowCreateModal(true)}
// // // // //                   className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
// // // // //                 >
// // // // //                   Create First Property
// // // // //                 </button>
// // // // //               </div>
// // // // //             ) : (
// // // // //               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
// // // // //                 {properties.map((item) => {
// // // // //                   const cover = item.images?.[0];
// // // // //                   const angleCount = item.images?.length || 0;
// // // // //                   const isDeletingThis =
// // // // //                     deleteMutation.isPending &&
// // // // //                     deleteMutation.variables === item._id;

// // // // //                   return (
// // // // //                     <article
// // // // //                       key={item._id}
// // // // //                       onClick={() => openPropertyDetail(item)}
// // // // //                       role="button"
// // // // //                       tabIndex={0}
// // // // //                       onKeyDown={(e) => {
// // // // //                         if (e.key === "Enter" || e.key === " ") {
// // // // //                           e.preventDefault();
// // // // //                           openPropertyDetail(item);
// // // // //                         }
// // // // //                       }}
// // // // //                       className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between hover:border-red-600/50 transition cursor-pointer"
// // // // //                     >
// // // // //                       <div>
// // // // //                         <div className="relative h-48 w-full bg-slate-900">
// // // // //                           {cover ? (
// // // // //                             <img
// // // // //                               src={cover}
// // // // //                               alt={item.title}
// // // // //                               className="w-full h-full object-cover"
// // // // //                             />
// // // // //                           ) : (
// // // // //                             <div className="w-full h-full flex items-center justify-center text-xs font-bold uppercase text-slate-400">
// // // // //                               No Image
// // // // //                             </div>
// // // // //                           )}

// // // // //                           <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 text-[#1E40AF] text-[10px] font-black uppercase tracking-wider">
// // // // //                             {item.category || "Engineering"}
// // // // //                           </span>

// // // // //                           <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/85 text-white text-[10px] font-bold flex items-center gap-1">
// // // // //                             <Layers className="w-3 h-3 text-orange-400" />
// // // // //                             {angleCount} {angleCount === 1 ? "Angle" : "Angles"}
// // // // //                           </span>
// // // // //                         </div>

// // // // //                         <div className="p-5 space-y-2.5">
// // // // //                           <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
// // // // //                             {item.title}
// // // // //                           </h3>
// // // // //                           <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
// // // // //                             <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
// // // // //                             {item.location}
// // // // //                           </p>
// // // // //                           <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
// // // // //                             {item.details}
// // // // //                           </p>
// // // // //                         </div>
// // // // //                       </div>

// // // // //                       <div
// // // // //                         className="px-5 py-4 border-t border-slate-200/70 flex items-center justify-between"
// // // // //                         onClick={(e) => e.stopPropagation()}
// // // // //                       >
// // // // //                         <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
// // // // //                           {item.status || "Active"}
// // // // //                         </span>

// // // // //                         <button
// // // // //                           type="button"
// // // // //                           disabled={isDeletingThis}
// // // // //                           onClick={() => deleteMutation.mutate(item._id)}
// // // // //                           className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition cursor-pointer"
// // // // //                         >
// // // // //                           <Trash2 className="w-3.5 h-3.5" />
// // // // //                           <span>
// // // // //                             {isDeletingThis ? "Deleting..." : "Delete"}
// // // // //                           </span>
// // // // //                         </button>
// // // // //                       </div>
// // // // //                     </article>
// // // // //                   );
// // // // //                 })}
// // // // //               </div>
// // // // //             )}
// // // // //           </>
// // // // //         )}

// // // // //         {/* CLIENTS TAB */}
// // // // //         {activeTab === "clients" && (
// // // // //           <div className="space-y-6">
// // // // //             <form
// // // // //               onSubmit={handleAddClient}
// // // // //               className="glass-panel rounded-3xl p-6 grid grid-cols-1 md:grid-cols-4 gap-3"
// // // // //             >
// // // // //               <input
// // // // //                 type="text"
// // // // //                 required
// // // // //                 value={newClientName}
// // // // //                 onChange={(e) => setNewClientName(e.target.value)}
// // // // //                 placeholder="Client Name"
// // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //               />
// // // // //               <input
// // // // //                 type="text"
// // // // //                 required
// // // // //                 value={newClientLocation}
// // // // //                 onChange={(e) => setNewClientLocation(e.target.value)}
// // // // //                 placeholder="Location (e.g. Apapa, Lagos)"
// // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //               />
// // // // //               <input
// // // // //                 type="text"
// // // // //                 value={newClientSector}
// // // // //                 onChange={(e) => setNewClientSector(e.target.value)}
// // // // //                 placeholder="Sector (optional)"
// // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //               />
// // // // //               <button
// // // // //                 type="submit"
// // // // //                 className="px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // //               >
// // // // //                 Add Client
// // // // //               </button>
// // // // //             </form>

// // // // //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // // //               {clients.map((client) => (
// // // // //                 <div
// // // // //                   key={client.id}
// // // // //                   className="glass-panel rounded-2xl p-5 flex items-center justify-between"
// // // // //                 >
// // // // //                   <div>
// // // // //                     <h3 className="font-black text-slate-900">{client.name}</h3>
// // // // //                     <p className="text-xs font-semibold text-slate-500 uppercase mt-0.5">
// // // // //                       {client.location} • {client.sector}
// // // // //                     </p>
// // // // //                   </div>
// // // // //                   <button
// // // // //                     type="button"
// // // // //                     onClick={() =>
// // // // //                       setClients((prev) =>
// // // // //                         prev.filter((c) => c.id !== client.id)
// // // // //                       )
// // // // //                     }
// // // // //                     className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
// // // // //                     aria-label={`Remove ${client.name}`}
// // // // //                   >
// // // // //                     <Trash2 className="w-4 h-4" />
// // // // //                   </button>
// // // // //                 </div>
// // // // //               ))}
// // // // //             </div>
// // // // //           </div>
// // // // //         )}

// // // // //         {/* SETTINGS TAB */}
// // // // //         {activeTab === "settings" && (
// // // // //           <div className="glass-panel rounded-3xl p-6 space-y-5 max-w-2xl">
// // // // //             <div>
// // // // //               <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
// // // // //                 API & Subdomain Configuration
// // // // //               </h3>
// // // // //               <p className="text-xs text-slate-500 mt-1">
// // // // //                 Target domain:{" "}
// // // // //                 <span className="font-bold">
// // // // //                   admin.chicotechnicalworks.com
// // // // //                 </span>
// // // // //               </p>
// // // // //             </div>

// // // // //             <div className="space-y-1.5">
// // // // //               <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // // //                 Active Backend API URL
// // // // //               </label>
// // // // //               <input
// // // // //                 type="text"
// // // // //                 readOnly
// // // // //                 value={apiUrlDisplay}
// // // // //                 className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700"
// // // // //               />
// // // // //             </div>

// // // // //             <div className="space-y-1.5">
// // // // //               <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // // //                 Multi-Angle Upload Order
// // // // //               </label>
// // // // //               <div className="flex flex-wrap gap-2">
// // // // //                 {ANGLE_HINTS.map((label, idx) => (
// // // // //                   <span
// // // // //                     key={label}
// // // // //                     className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700"
// // // // //                   >
// // // // //                     0{idx + 1}. {label}
// // // // //                   </span>
// // // // //                 ))}
// // // // //               </div>
// // // // //             </div>
// // // // //           </div>
// // // // //         )}
// // // // //       </main>

// // // // //       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
// // // // //       {showCreateModal && (
// // // // //         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
// // // // //           <div
// // // // //             className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
// // // // //             onClick={() => setShowCreateModal(false)}
// // // // //           />
// // // // //           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
// // // // //             <div className="flex items-center justify-between">
// // // // //               <h2 className="text-xl font-black uppercase tracking-tight">
// // // // //                 New Property / Project
// // // // //               </h2>
// // // // //               <button
// // // // //                 type="button"
// // // // //                 onClick={() => setShowCreateModal(false)}
// // // // //                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
// // // // //               >
// // // // //                 <X className="w-4 h-4" />
// // // // //               </button>
// // // // //             </div>

// // // // //             <form onSubmit={handleCreateSubmit} className="space-y-4">
// // // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // //                 <div className="space-y-1">
// // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                     Title
// // // // //                   </label>
// // // // //                   <input
// // // // //                     type="text"
// // // // //                     required
// // // // //                     value={title}
// // // // //                     onChange={(e) => setTitle(e.target.value)}
// // // // //                     placeholder="Steel Platform Installation"
// // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                   />
// // // // //                 </div>

// // // // //                 <div className="space-y-1">
// // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                     Location
// // // // //                   </label>
// // // // //                   <input
// // // // //                     type="text"
// // // // //                     required
// // // // //                     value={location}
// // // // //                     onChange={(e) => setLocation(e.target.value)}
// // // // //                     placeholder="Apapa, Lagos"
// // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                   />
// // // // //                 </div>
// // // // //               </div>

// // // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // //                 <div className="space-y-1">
// // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                     Category
// // // // //                   </label>
// // // // //                   <input
// // // // //                     type="text"
// // // // //                     required
// // // // //                     value={category}
// // // // //                     onChange={(e) => setCategory(e.target.value)}
// // // // //                     placeholder="Fabrication"
// // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                   />
// // // // //                 </div>

// // // // //                 <div className="space-y-1">
// // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                     Status
// // // // //                   </label>
// // // // //                   <input
// // // // //                     type="text"
// // // // //                     required
// // // // //                     value={status}
// // // // //                     onChange={(e) => setStatus(e.target.value)}
// // // // //                     placeholder="Completed"
// // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                   />
// // // // //                 </div>
// // // // //               </div>

// // // // //               <div className="space-y-1">
// // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                   Specs (comma-separated)
// // // // //                 </label>
// // // // //                 <input
// // // // //                   type="text"
// // // // //                   value={specsText}
// // // // //                   onChange={(e) => setSpecsText(e.target.value)}
// // // // //                   placeholder="Steel, Welding, HSSE"
// // // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                 />
// // // // //               </div>

// // // // //               <div className="space-y-1">
// // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                   Details
// // // // //                 </label>
// // // // //                 <textarea
// // // // //                   rows={3}
// // // // //                   required
// // // // //                   value={details}
// // // // //                   onChange={(e) => setDetails(e.target.value)}
// // // // //                   placeholder="Project scope, structural notes, and site overview..."
// // // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // //                 />
// // // // //               </div>

// // // // //               <div className="space-y-1.5">
// // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // //                   Project Images (Select Front, Side, Back, Top angles)
// // // // //                 </label>
// // // // //                 <input
// // // // //                   type="file"
// // // // //                   accept="image/*"
// // // // //                   multiple
// // // // //                   onChange={(e) =>
// // // // //                     setSelectedFiles(Array.from(e.target.files || []))
// // // // //                   }
// // // // //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-bold hover:file:bg-red-600 cursor-pointer"
// // // // //                 />
// // // // //                 {selectedFiles.length > 0 && (
// // // // //                   <p className="text-xs font-semibold text-[#1E40AF]">
// // // // //                     {selectedFiles.length} file(s) selected:{" "}
// // // // //                     {selectedFiles.map((f) => f.name).join(", ")}
// // // // //                   </p>
// // // // //                 )}
// // // // //               </div>

// // // // //               <div className="pt-2 flex justify-end gap-3">
// // // // //                 <button
// // // // //                   type="button"
// // // // //                   onClick={() => setShowCreateModal(false)}
// // // // //                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-bold uppercase text-slate-700 cursor-pointer"
// // // // //                 >
// // // // //                   Cancel
// // // // //                 </button>
// // // // //                 <button
// // // // //                   type="submit"
// // // // //                   disabled={createMutation.isPending}
// // // // //                   className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // //                 >
// // // // //                   {createMutation.isPending ? "Uploading..." : "Save Property"}
// // // // //                 </button>
// // // // //               </div>
// // // // //             </form>
// // // // //           </div>
// // // // //         </div>
// // // // //       )}
// // // // //     </div>
// // // // //   );
// // // // // }

// // // // // // import { useState, type FormEvent } from "react";
// // // // // // import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
// // // // // // import {
// // // // // //   Building2,
// // // // // //   Users,
// // // // // //   Settings,
// // // // // //   Plus,
// // // // // //   Trash2,
// // // // // //   LogOut,
// // // // // //   MapPin,
// // // // // //   Layers,
// // // // // //   Loader2,
// // // // // //   X,
// // // // // //   RefreshCw,
// // // // // // } from "lucide-react";
// // // // // // import {
// // // // // //   createProperty,
// // // // // //   deleteProperty,
// // // // // //   fetchProperties,
// // // // // //   getApiBaseUrl,
// // // // // //   setAuthToken,
// // // // // //   type ClientRecord,
// // // // // //   type PropertyRecord,
// // // // // // } from "../lib/adminApi";

// // // // // // type NavTab = "properties" | "clients" | "settings";

// // // // // // const ANGLE_HINTS = [
// // // // // //   "Front View",
// // // // // //   "Side View",
// // // // // //   "Back View",
// // // // // //   "Top View",
// // // // // //   "Detail View",
// // // // // // ];

// // // // // // const INITIAL_CLIENTS: ClientRecord[] = [
// // // // // //   {
// // // // // //     id: "1",
// // // // // //     name: "Crown Flour Mills",
// // // // // //     location: "Apapa, Lagos",
// // // // // //     sector: "Milling & Food Processing",
// // // // // //   },
// // // // // //   {
// // // // // //     id: "2",
// // // // // //     name: "Bajaj Steel",
// // // // // //     location: "Ghana",
// // // // // //     sector: "Steel & Industrial Fabrication",
// // // // // //   },
// // // // // //   {
// // // // // //     id: "3",
// // // // // //     name: "BUA Flour Mills",
// // // // // //     location: "Apapa, Lagos",
// // // // // //     sector: "Milling & Industrial Systems",
// // // // // //   },
// // // // // //   {
// // // // // //     id: "4",
// // // // // //     name: "Olam Agri",
// // // // // //     location: "Ghana",
// // // // // //     sector: "Agri-Industrial Operations",
// // // // // //   },
// // // // // // ];

// // // // // // interface AdminDashboardProps {
// // // // // //   onLogout: () => void;
// // // // // // }

// // // // // // export function AdminDashboard({ onLogout }: AdminDashboardProps) {
// // // // // //   const queryClient = useQueryClient();
// // // // // //   const [activeTab, setActiveTab] = useState<NavTab>("properties");
// // // // // //   const [showCreateModal, setShowCreateModal] = useState(false);
// // // // // //   const [actionError, setActionError] = useState<string | null>(null);

// // // // // //   // Create form state
// // // // // //   const [title, setTitle] = useState("");
// // // // // //   const [location, setLocation] = useState("");
// // // // // //   const [category, setCategory] = useState("Fabrication");
// // // // // //   const [status, setStatus] = useState("Completed");
// // // // // //   const [specsText, setSpecsText] = useState("");
// // // // // //   const [details, setDetails] = useState("");
// // // // // //   const [selectedFiles, setSelectedFiles] = useState<File[]>([]);

// // // // // //   // Clients & settings state
// // // // // //   const [clients, setClients] = useState<ClientRecord[]>(INITIAL_CLIENTS);
// // // // // //   const [newClientName, setNewClientName] = useState("");
// // // // // //   const [newClientLocation, setNewClientLocation] = useState("");
// // // // // //   const [newClientSector, setNewClientSector] = useState("");
// // // // // //   const apiUrlDisplay = getApiBaseUrl();

// // // // // //   const {
// // // // // //     data: properties = [],
// // // // // //     isPending,
// // // // // //     isFetching,
// // // // // //     isError,
// // // // // //     error,
// // // // // //     refetch,
// // // // // //   } = useQuery<PropertyRecord[]>({
// // // // // //     queryKey: ["projects"],
// // // // // //     queryFn: fetchProperties,
// // // // // //   });

// // // // // //   const createMutation = useMutation({
// // // // // //     mutationFn: createProperty,
// // // // // //     onSuccess: async () => {
// // // // // //       setActionError(null);
// // // // // //       setTitle("");
// // // // // //       setLocation("");
// // // // // //       setCategory("Fabrication");
// // // // // //       setStatus("Completed");
// // // // // //       setSpecsText("");
// // // // // //       setDetails("");
// // // // // //       setSelectedFiles([]);
// // // // // //       setShowCreateModal(false);
// // // // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // // // //     },
// // // // // //     onError: (err: unknown) => {
// // // // // //       setActionError(
// // // // // //         err instanceof Error ? err.message : "Error creating property."
// // // // // //       );
// // // // // //     },
// // // // // //   });

// // // // // //   const deleteMutation = useMutation({
// // // // // //     mutationFn: deleteProperty,
// // // // // //     onSuccess: async () => {
// // // // // //       setActionError(null);
// // // // // //       await queryClient.invalidateQueries({ queryKey: ["projects"] });
// // // // // //     },
// // // // // //     onError: (err: unknown) => {
// // // // // //       setActionError(
// // // // // //         err instanceof Error ? err.message : "Failed to delete property."
// // // // // //       );
// // // // // //     },
// // // // // //   });

// // // // // //   function handleCreateSubmit(e: FormEvent) {
// // // // // //     e.preventDefault();
// // // // // //     setActionError(null);
// // // // // //     const specs = specsText
// // // // // //       .split(",")
// // // // // //       .map((s) => s.trim())
// // // // // //       .filter(Boolean);

// // // // // //     createMutation.mutate({
// // // // // //       title,
// // // // // //       location,
// // // // // //       category,
// // // // // //       status,
// // // // // //       details,
// // // // // //       specs,
// // // // // //       images: selectedFiles,
// // // // // //     });
// // // // // //   }

// // // // // //   function handleAddClient(e: FormEvent) {
// // // // // //     e.preventDefault();
// // // // // //     if (!newClientName.trim() || !newClientLocation.trim()) return;
// // // // // //     setClients((prev) => [
// // // // // //       ...prev,
// // // // // //       {
// // // // // //         id: String(Date.now()),
// // // // // //         name: newClientName.trim(),
// // // // // //         location: newClientLocation.trim(),
// // // // // //         sector: newClientSector.trim() || "Industrial Engineering",
// // // // // //       },
// // // // // //     ]);
// // // // // //     setNewClientName("");
// // // // // //     setNewClientLocation("");
// // // // // //     setNewClientSector("");
// // // // // //   }

// // // // // //   function handleSignOut() {
// // // // // //     setAuthToken(null);
// // // // // //     onLogout();
// // // // // //   }

// // // // // //   const combinedError =
// // // // // //     actionError ||
// // // // // //     (isError
// // // // // //       ? error instanceof Error
// // // // // //         ? error.message
// // // // // //         : "Could not load properties."
// // // // // //       : null);

// // // // // //   return (
// // // // // //     <div className="min-h-screen flex flex-col lg:flex-row bg-[#F8FAFC] text-slate-900">
// // // // // //       {/* Sidebar */}
// // // // // //       <aside className="w-full lg:w-64 glass-dark text-white p-5 flex flex-col justify-between shrink-0">
// // // // // //         <div className="space-y-8">
// // // // // //           <div className="flex items-center justify-between lg:block">
// // // // // //             <div>
// // // // // //               <span className="inline-block px-2 py-0.5 rounded bg-red-600 text-[10px] font-black uppercase tracking-widest">
// // // // // //                 Admin
// // // // // //               </span>
// // // // // //               <h2 className="text-lg font-black uppercase tracking-tight mt-1.5">
// // // // // //                 CHICO Technical<span className="text-orange-500">.</span>
// // // // // //               </h2>
// // // // // //             </div>
// // // // // //           </div>

// // // // // //           <nav className="flex lg:flex-col gap-2 overflow-x-auto">
// // // // // //             <button
// // // // // //               type="button"
// // // // // //               onClick={() => setActiveTab("properties")}
// // // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // // //                 activeTab === "properties"
// // // // // //                   ? "bg-red-600 text-white"
// // // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // // //               }`}
// // // // // //             >
// // // // // //               <Building2 className="w-4 h-4" />
// // // // // //               <span>Properties</span>
// // // // // //             </button>

// // // // // //             <button
// // // // // //               type="button"
// // // // // //               onClick={() => setActiveTab("clients")}
// // // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // // //                 activeTab === "clients"
// // // // // //                   ? "bg-[#1E40AF] text-white"
// // // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // // //               }`}
// // // // // //             >
// // // // // //               <Users className="w-4 h-4" />
// // // // // //               <span>Clients</span>
// // // // // //             </button>

// // // // // //             <button
// // // // // //               type="button"
// // // // // //               onClick={() => setActiveTab("settings")}
// // // // // //               className={`flex items-center gap-3 px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition whitespace-nowrap cursor-pointer ${
// // // // // //                 activeTab === "settings"
// // // // // //                   ? "bg-slate-700 text-white"
// // // // // //                   : "text-slate-300 hover:bg-slate-800"
// // // // // //               }`}
// // // // // //             >
// // // // // //               <Settings className="w-4 h-4" />
// // // // // //               <span>Settings</span>
// // // // // //             </button>
// // // // // //           </nav>
// // // // // //         </div>

// // // // // //         <button
// // // // // //           type="button"
// // // // // //           onClick={handleSignOut}
// // // // // //           className="mt-6 lg:mt-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800/90 hover:bg-red-600 text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-white transition cursor-pointer"
// // // // // //         >
// // // // // //           <LogOut className="w-4 h-4" />
// // // // // //           <span>Sign Out</span>
// // // // // //         </button>
// // // // // //       </aside>

// // // // // //       {/* Main Content */}
// // // // // //       <main className="flex-1 p-5 sm:p-8 space-y-6">
// // // // // //         <header className="glass-panel rounded-3xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
// // // // // //           <div>
// // // // // //             <p className="text-[11px] font-bold uppercase tracking-widest text-[#1E40AF]">
// // // // // //               CHICO Technical Works Workspace
// // // // // //             </p>
// // // // // //             <h1 className="text-2xl sm:text-3xl font-black uppercase tracking-tight capitalize mt-0.5">
// // // // // //               {activeTab}
// // // // // //             </h1>
// // // // // //           </div>

// // // // // //           <div className="flex items-center gap-3">
// // // // // //             {activeTab === "properties" && (
// // // // // //               <>
// // // // // //                 <button
// // // // // //                   type="button"
// // // // // //                   onClick={() => refetch()}
// // // // // //                   disabled={isFetching}
// // // // // //                   className="p-3 rounded-2xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition cursor-pointer"
// // // // // //                   aria-label="Refresh properties"
// // // // // //                 >
// // // // // //                   <RefreshCw
// // // // // //                     className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`}
// // // // // //                   />
// // // // // //                 </button>
// // // // // //                 <button
// // // // // //                   type="button"
// // // // // //                   onClick={() => {
// // // // // //                     setActionError(null);
// // // // // //                     setShowCreateModal(true);
// // // // // //                   }}
// // // // // //                   className="px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-2 transition cursor-pointer"
// // // // // //                 >
// // // // // //                   <Plus className="w-4 h-4" />
// // // // // //                   <span>Add Property</span>
// // // // // //                 </button>
// // // // // //               </>
// // // // // //             )}
// // // // // //           </div>
// // // // // //         </header>

// // // // // //         {combinedError && (
// // // // // //           <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
// // // // // //             {combinedError}
// // // // // //           </div>
// // // // // //         )}

// // // // // //         {/* PROPERTIES TAB (GET + DELETE + CREATE MODAL) */}
// // // // // //         {activeTab === "properties" && (
// // // // // //           <>
// // // // // //             {isPending ? (
// // // // // //               <div className="glass-panel rounded-3xl p-16 flex flex-col items-center justify-center gap-3">
// // // // // //                 <Loader2 className="w-8 h-8 text-red-600 animate-spin" />
// // // // // //                 <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
// // // // // //                   Loading Properties...
// // // // // //                 </p>
// // // // // //               </div>
// // // // // //             ) : properties.length === 0 ? (
// // // // // //               <div className="glass-panel rounded-3xl p-12 text-center space-y-3">
// // // // // //                 <p className="text-sm font-bold text-slate-600">
// // // // // //                   No properties found yet.
// // // // // //                 </p>
// // // // // //                 <button
// // // // // //                   type="button"
// // // // // //                   onClick={() => setShowCreateModal(true)}
// // // // // //                   className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-bold uppercase tracking-wider cursor-pointer"
// // // // // //                 >
// // // // // //                   Create First Property
// // // // // //                 </button>
// // // // // //               </div>
// // // // // //             ) : (
// // // // // //               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
// // // // // //                 {properties.map((item) => {
// // // // // //                   const cover = item.images?.[0];
// // // // // //                   const angleCount = item.images?.length || 0;
// // // // // //                   const isDeletingThis =
// // // // // //                     deleteMutation.isPending &&
// // // // // //                     deleteMutation.variables === item._id;

// // // // // //                   return (
// // // // // //                     <article
// // // // // //                       key={item._id}
// // // // // //                       className="glass-panel rounded-3xl overflow-hidden flex flex-col justify-between"
// // // // // //                     >
// // // // // //                       <div>
// // // // // //                         <div className="relative h-48 w-full bg-slate-900">
// // // // // //                           {cover ? (
// // // // // //                             <img
// // // // // //                               src={cover}
// // // // // //                               alt={item.title}
// // // // // //                               className="w-full h-full object-cover"
// // // // // //                             />
// // // // // //                           ) : (
// // // // // //                             <div className="w-full h-full flex items-center justify-center text-xs font-bold uppercase text-slate-400">
// // // // // //                               No Image
// // // // // //                             </div>
// // // // // //                           )}

// // // // // //                           <span className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 text-[#1E40AF] text-[10px] font-black uppercase tracking-wider">
// // // // // //                             {item.category || "Engineering"}
// // // // // //                           </span>

// // // // // //                           <span className="absolute bottom-3 right-3 px-2.5 py-1 rounded-full bg-slate-900/85 text-white text-[10px] font-bold flex items-center gap-1">
// // // // // //                             <Layers className="w-3 h-3 text-orange-400" />
// // // // // //                             {angleCount}{" "}
// // // // // //                             {angleCount === 1 ? "Angle" : "Angles"}
// // // // // //                           </span>
// // // // // //                         </div>

// // // // // //                         <div className="p-5 space-y-2.5">
// // // // // //                           <h3 className="text-lg font-black text-slate-900 uppercase tracking-tight">
// // // // // //                             {item.title}
// // // // // //                           </h3>
// // // // // //                           <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 uppercase">
// // // // // //                             <MapPin className="w-3.5 h-3.5 text-red-600 shrink-0" />
// // // // // //                             {item.location}
// // // // // //                           </p>
// // // // // //                           <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
// // // // // //                             {item.details}
// // // // // //                           </p>
// // // // // //                         </div>
// // // // // //                       </div>

// // // // // //                       <div className="px-5 py-4 border-t border-slate-200/70 flex items-center justify-between">
// // // // // //                         <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
// // // // // //                           {item.status || "Active"}
// // // // // //                         </span>

// // // // // //                         <button
// // // // // //                           type="button"
// // // // // //                           disabled={isDeletingThis}
// // // // // //                           onClick={() => deleteMutation.mutate(item._id)}
// // // // // //                           className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-600 text-red-600 hover:text-white text-xs font-bold transition cursor-pointer"
// // // // // //                         >
// // // // // //                           <Trash2 className="w-3.5 h-3.5" />
// // // // // //                           <span>
// // // // // //                             {isDeletingThis ? "Deleting..." : "Delete"}
// // // // // //                           </span>
// // // // // //                         </button>
// // // // // //                       </div>
// // // // // //                     </article>
// // // // // //                   );
// // // // // //                 })}
// // // // // //               </div>
// // // // // //             )}
// // // // // //           </>
// // // // // //         )}

// // // // // //         {/* CLIENTS TAB */}
// // // // // //         {activeTab === "clients" && (
// // // // // //           <div className="space-y-6">
// // // // // //             <form
// // // // // //               onSubmit={handleAddClient}
// // // // // //               className="glass-panel rounded-3xl p-6 grid grid-cols-1 md:grid-cols-4 gap-3"
// // // // // //             >
// // // // // //               <input
// // // // // //                 type="text"
// // // // // //                 required
// // // // // //                 value={newClientName}
// // // // // //                 onChange={(e) => setNewClientName(e.target.value)}
// // // // // //                 placeholder="Client Name"
// // // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //               />
// // // // // //               <input
// // // // // //                 type="text"
// // // // // //                 required
// // // // // //                 value={newClientLocation}
// // // // // //                 onChange={(e) => setNewClientLocation(e.target.value)}
// // // // // //                 placeholder="Location (e.g. Apapa, Lagos)"
// // // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //               />
// // // // // //               <input
// // // // // //                 type="text"
// // // // // //                 value={newClientSector}
// // // // // //                 onChange={(e) => setNewClientSector(e.target.value)}
// // // // // //                 placeholder="Sector (optional)"
// // // // // //                 className="px-4 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //               />
// // // // // //               <button
// // // // // //                 type="submit"
// // // // // //                 className="px-4 py-2.5 rounded-xl bg-[#1E40AF] hover:bg-blue-900 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // // //               >
// // // // // //                 Add Client
// // // // // //               </button>
// // // // // //             </form>

// // // // // //             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
// // // // // //               {clients.map((client) => (
// // // // // //                 <div
// // // // // //                   key={client.id}
// // // // // //                   className="glass-panel rounded-2xl p-5 flex items-center justify-between"
// // // // // //                 >
// // // // // //                   <div>
// // // // // //                     <h3 className="font-black text-slate-900">{client.name}</h3>
// // // // // //                     <p className="text-xs font-semibold text-slate-500 uppercase mt-0.5">
// // // // // //                       {client.location} • {client.sector}
// // // // // //                     </p>
// // // // // //                   </div>
// // // // // //                   <button
// // // // // //                     type="button"
// // // // // //                     onClick={() =>
// // // // // //                       setClients((prev) =>
// // // // // //                         prev.filter((c) => c.id !== client.id)
// // // // // //                       )
// // // // // //                     }
// // // // // //                     className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 transition cursor-pointer"
// // // // // //                     aria-label={`Remove ${client.name}`}
// // // // // //                   >
// // // // // //                     <Trash2 className="w-4 h-4" />
// // // // // //                   </button>
// // // // // //                 </div>
// // // // // //               ))}
// // // // // //             </div>
// // // // // //           </div>
// // // // // //         )}

// // // // // //         {/* SETTINGS TAB */}
// // // // // //         {activeTab === "settings" && (
// // // // // //           <div className="glass-panel rounded-3xl p-6 space-y-5 max-w-2xl">
// // // // // //             <div>
// // // // // //               <h3 className="text-sm font-black uppercase tracking-wider text-slate-900">
// // // // // //                 API & Subdomain Configuration
// // // // // //               </h3>
// // // // // //               <p className="text-xs text-slate-500 mt-1">
// // // // // //                 Target domain:{" "}
// // // // // //                 <span className="font-bold">
// // // // // //                   admin.chicotechnicalworks.com
// // // // // //                 </span>
// // // // // //               </p>
// // // // // //             </div>

// // // // // //             <div className="space-y-1.5">
// // // // // //               <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // // // //                 Active Backend API URL
// // // // // //               </label>
// // // // // //               <input
// // // // // //                 type="text"
// // // // // //                 readOnly
// // // // // //                 value={apiUrlDisplay}
// // // // // //                 className="w-full px-4 py-2.5 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono text-slate-700"
// // // // // //               />
// // // // // //             </div>

// // // // // //             <div className="space-y-1.5">
// // // // // //               <label className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
// // // // // //                 Multi-Angle Upload Order
// // // // // //               </label>
// // // // // //               <div className="flex flex-wrap gap-2">
// // // // // //                 {ANGLE_HINTS.map((label, idx) => (
// // // // // //                   <span
// // // // // //                     key={label}
// // // // // //                     className="px-3 py-1 rounded-full bg-white border border-slate-200 text-xs font-semibold text-slate-700"
// // // // // //                   >
// // // // // //                     0{idx + 1}. {label}
// // // // // //                   </span>
// // // // // //                 ))}
// // // // // //               </div>
// // // // // //             </div>
// // // // // //           </div>
// // // // // //         )}
// // // // // //       </main>

// // // // // //       {/* CREATE PROPERTY MODAL (POST /api/projects) */}
// // // // // //       {showCreateModal && (
// // // // // //         <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
// // // // // //           <div
// // // // // //             className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
// // // // // //             onClick={() => setShowCreateModal(false)}
// // // // // //           />
// // // // // //           <div className="relative z-10 w-full max-w-xl max-h-[90vh] overflow-y-auto glass-panel rounded-3xl p-6 sm:p-8 space-y-5">
// // // // // //             <div className="flex items-center justify-between">
// // // // // //               <h2 className="text-xl font-black uppercase tracking-tight">
// // // // // //                 New Property / Project
// // // // // //               </h2>
// // // // // //               <button
// // // // // //                 type="button"
// // // // // //                 onClick={() => setShowCreateModal(false)}
// // // // // //                 className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 cursor-pointer"
// // // // // //               >
// // // // // //                 <X className="w-4 h-4" />
// // // // // //               </button>
// // // // // //             </div>

// // // // // //             <form onSubmit={handleCreateSubmit} className="space-y-4">
// // // // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // // //                 <div className="space-y-1">
// // // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                     Title
// // // // // //                   </label>
// // // // // //                   <input
// // // // // //                     type="text"
// // // // // //                     required
// // // // // //                     value={title}
// // // // // //                     onChange={(e) => setTitle(e.target.value)}
// // // // // //                     placeholder="Steel Platform Installation"
// // // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                   />
// // // // // //                 </div>

// // // // // //                 <div className="space-y-1">
// // // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                     Location
// // // // // //                   </label>
// // // // // //                   <input
// // // // // //                     type="text"
// // // // // //                     required
// // // // // //                     value={location}
// // // // // //                     onChange={(e) => setLocation(e.target.value)}
// // // // // //                     placeholder="Apapa, Lagos"
// // // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                   />
// // // // // //                 </div>
// // // // // //               </div>

// // // // // //               <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
// // // // // //                 <div className="space-y-1">
// // // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                     Category
// // // // // //                   </label>
// // // // // //                   <input
// // // // // //                     type="text"
// // // // // //                     required
// // // // // //                     value={category}
// // // // // //                     onChange={(e) => setCategory(e.target.value)}
// // // // // //                     placeholder="Fabrication"
// // // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                   />
// // // // // //                 </div>

// // // // // //                 <div className="space-y-1">
// // // // // //                   <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                     Status
// // // // // //                   </label>
// // // // // //                   <input
// // // // // //                     type="text"
// // // // // //                     required
// // // // // //                     value={status}
// // // // // //                     onChange={(e) => setStatus(e.target.value)}
// // // // // //                     placeholder="Completed"
// // // // // //                     className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                   />
// // // // // //                 </div>
// // // // // //               </div>

// // // // // //               <div className="space-y-1">
// // // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                   Specs (comma-separated)
// // // // // //                 </label>
// // // // // //                 <input
// // // // // //                   type="text"
// // // // // //                   value={specsText}
// // // // // //                   onChange={(e) => setSpecsText(e.target.value)}
// // // // // //                   placeholder="Steel, Welding, HSSE"
// // // // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                 />
// // // // // //               </div>

// // // // // //               <div className="space-y-1">
// // // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                   Details
// // // // // //                 </label>
// // // // // //                 <textarea
// // // // // //                   rows={3}
// // // // // //                   required
// // // // // //                   value={details}
// // // // // //                   onChange={(e) => setDetails(e.target.value)}
// // // // // //                   placeholder="Project scope, structural notes, and site overview..."
// // // // // //                   className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-slate-200 text-sm"
// // // // // //                 />
// // // // // //               </div>

// // // // // //               <div className="space-y-1.5">
// // // // // //                 <label className="text-[11px] font-bold uppercase text-slate-600">
// // // // // //                   Project Images (Select Front, Side, Back, Top angles)
// // // // // //                 </label>
// // // // // //                 <input
// // // // // //                   type="file"
// // // // // //                   accept="image/*"
// // // // // //                   multiple
// // // // // //                   onChange={(e) =>
// // // // // //                     setSelectedFiles(Array.from(e.target.files || []))
// // // // // //                   }
// // // // // //                   className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:bg-slate-900 file:text-white file:font-bold hover:file:bg-red-600 cursor-pointer"
// // // // // //                 />
// // // // // //                 {selectedFiles.length > 0 && (
// // // // // //                   <p className="text-xs font-semibold text-[#1E40AF]">
// // // // // //                     {selectedFiles.length} file(s) selected:{" "}
// // // // // //                     {selectedFiles.map((f) => f.name).join(", ")}
// // // // // //                   </p>
// // // // // //                 )}
// // // // // //               </div>

// // // // // //               <div className="pt-2 flex justify-end gap-3">
// // // // // //                 <button
// // // // // //                   type="button"
// // // // // //                   onClick={() => setShowCreateModal(false)}
// // // // // //                   className="px-4 py-2.5 rounded-xl bg-slate-100 text-xs font-bold uppercase text-slate-700 cursor-pointer"
// // // // // //                 >
// // // // // //                   Cancel
// // // // // //                 </button>
// // // // // //                 <button
// // // // // //                   type="submit"
// // // // // //                   disabled={createMutation.isPending}
// // // // // //                   className="px-6 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-xs font-black uppercase tracking-wider cursor-pointer"
// // // // // //                 >
// // // // // //                   {createMutation.isPending ? "Uploading..." : "Save Property"}
// // // // // //                 </button>
// // // // // //               </div>
// // // // // //             </form>
// // // // // //           </div>
// // // // // //         </div>
// // // // // //       )}
// // // // // //     </div>
// // // // // //   );
// // // // // // }
