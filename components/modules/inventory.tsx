import { useState, useEffect, useMemo, Fragment } from "react";
import { generateDummyData } from "@/lib/dummyData";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Edit2,
  Trash2,
  AlertTriangle,
  Archive,
  Loader2,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Package,
  DollarSign,
  AlertCircle,
  Search,
  Check,
  X,
  ChevronDown,
  Tag,
  RefreshCw,
  Copy,
  Container,
  Truck,
  Users,
  MapPin,
  Phone,
  Mail,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { motion, AnimatePresence, Variants } from "framer-motion";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

// --- Interfaces ---
interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock: number;
  price: number;
  unit: string;
  category: string;
  archived: boolean;
}

interface MaterialItem {
  id: string;
  name: string;
  sku: string;
  quantity: number;
  min_stock: number;
  cost: number;
  unit: string;
  category: string;
  supplier: string;
  expiry_date: string | null;
  archived: boolean;
}

interface SupplierItem {
  id: string;
  name: string;
  contact_person: string;
  email: string;
  phone: string;
  address: string;
  category: string;
  archived: boolean;
}

type Tab = "products" | "materials" | "suppliers";
type SortKey =
  | keyof InventoryItem
  | keyof MaterialItem
  | keyof SupplierItem
  | "total_value";

// --- Animation Variants ---
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.1 },
  },
};

const itemVariants: Variants = {
  hidden: { y: 20, opacity: 0 },
  visible: {
    y: 0,
    opacity: 1,
    transition: { type: "spring", stiffness: 100 },
  },
};

const tabVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, when: "beforeChildren", staggerChildren: 0.1 },
  },
  exit: { opacity: 0, y: -20, transition: { duration: 0.2 } },
};

const modalVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95, y: "-50%", x: "-50%" },
  visible: {
    opacity: 1,
    scale: 1,
    y: "-50%",
    x: "-50%",
    transition: { duration: 0.2 },
  },
  exit: { opacity: 0, scale: 0.95, y: "-50%", transition: { duration: 0.1 } },
};

const backdropVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1 },
  exit: { opacity: 0 },
};

// --- Helper: Get Saved Sort Config ---
const getSavedSortConfig = (key: string, defaultSort: any) => {
  if (typeof window === "undefined") return defaultSort;
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : defaultSort;
  } catch (error) {
    console.error("Error reading sort config from local storage:", error);
    return defaultSort;
  }
};

export function Inventory() {
  // --- Tab State ---
  const [activeTab, setActiveTab] = useState<Tab>("products");

  // --- Shared State ---
  const [loading, setLoading] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Selection & Alerts
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [alertConfig, setAlertConfig] = useState<{
    isOpen: boolean;
    ids: string[];
    type: "archive" | "unarchive" | "delete" | null;
  }>({ isOpen: false, ids: [], type: null });

  // Category Selector UI State
  const [isCategorySelectorOpen, setIsCategorySelectorOpen] = useState(false);
  const [categorySearchTerm, setCategorySearchTerm] = useState("");

  // Supplier Selector UI State
  const [isSupplierSelectorOpen, setIsSupplierSelectorOpen] = useState(false);
  const [supplierSelectorSearchTerm, setSupplierSelectorSearchTerm] =
    useState("");

  // --- Products State ---
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [productSearchTerm, setProductSearchTerm] = useState("");
  const [viewArchivedProducts, setViewArchivedProducts] = useState(false);
  const [showProductForm, setShowProductForm] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [productCategoryFilter, setProductCategoryFilter] = useState("all");
  const [productFormData, setProductFormData] = useState({
    name: "",
    sku: "",
    quantity: "",
    unit: "pcs",
    min_stock: "",
    price: "",
    category: "",
  });

  const [productSortConfig, setProductSortConfig] = useState<{
    key: SortKey;
    direction: "asc" | "desc";
  }>(() =>
    getSavedSortConfig("inventory_product_sort", {
      key: "name",
      direction: "asc",
    }),
  );

  // --- Materials State ---
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [materialSearchTerm, setMaterialSearchTerm] = useState("");
  const [viewArchivedMaterials, setViewArchivedMaterials] = useState(false);
  const [showMaterialForm, setShowMaterialForm] = useState(false);
  const [editingMaterialId, setEditingMaterialId] = useState<string | null>(
    null,
  );
  const [materialCategoryFilter, setMaterialCategoryFilter] = useState("all");
  const [materialFormData, setMaterialFormData] = useState({
    name: "",
    quantity: "",
    unit: "pcs",
    supplier: "",
    cost: "",
    expiry_date: "",
    category: "",
    min_stock: "10",
  });

  const [materialSortConfig, setMaterialSortConfig] = useState<{
    key: SortKey;
    direction: "asc" | "desc";
  }>(() =>
    getSavedSortConfig("inventory_material_sort", {
      key: "name",
      direction: "asc",
    }),
  );

  // --- Suppliers State ---
  const [suppliers, setSuppliers] = useState<SupplierItem[]>([]);
  const [supplierSearchTerm, setSupplierSearchTerm] = useState("");
  const [viewArchivedSuppliers, setViewArchivedSuppliers] = useState(false);
  const [showSupplierForm, setShowSupplierForm] = useState(false);
  const [editingSupplierId, setEditingSupplierId] = useState<string | null>(
    null,
  );
  const [supplierFormData, setSupplierFormData] = useState({
    name: "",
    contact_person: "",
    email: "",
    phone: "",
    address: "",
    category: "",
  });

  const [supplierSortConfig, setSupplierSortConfig] = useState<{
    key: SortKey;
    direction: "asc" | "desc";
  }>(() =>
    getSavedSortConfig("inventory_supplier_sort", {
      key: "name",
      direction: "asc",
    }),
  );

  // --- Effects to Save Sort Configs ---
  useEffect(() => {
    localStorage.setItem(
      "inventory_product_sort",
      JSON.stringify(productSortConfig),
    );
  }, [productSortConfig]);

  useEffect(() => {
    localStorage.setItem(
      "inventory_material_sort",
      JSON.stringify(materialSortConfig),
    );
  }, [materialSortConfig]);

  useEffect(() => {
    localStorage.setItem(
      "inventory_supplier_sort",
      JSON.stringify(supplierSortConfig),
    );
  }, [supplierSortConfig]);

  // --- Fetch Data ---
  async function fetchData() {
    setLoading(true);

    const dummyData = generateDummyData();

    // Map the dummy inventory data
    const mappedProducts: InventoryItem[] = dummyData.inventory.map((item: any) => ({
      id: item.id.toString(),
      name: item.name,
      sku: `SKU-${item.id}`,
      quantity: item.quantity,
      min_stock: item.min_stock,
      price: item.price,
      unit: "pcs",
      category: "General",
      archived: item.archived || false,
    }));
    setItems(mappedProducts);

    // Map the dummy material data
    const mappedMaterials: MaterialItem[] = (dummyData.materials || []).map((item: any) => ({
      id: item.id.toString(),
      name: item.name,
      sku: `MAT-${item.id}`,
      quantity: item.quantity,
      min_stock: item.min_stock,
      cost: item.cost,
      unit: item.unit || "pcs",
      category: item.category || "General",
      supplier: item.supplier || "",
      expiry_date: item.expiry_date || null,
      archived: item.archived || false,
    }));
    setMaterials(mappedMaterials);

    // Map the dummy supplier data
    const mappedSuppliers: SupplierItem[] = (dummyData.suppliers || []).map((item: any) => ({
      id: item.id.toString(),
      name: item.name,
      contact_person: item.contact_person || "",
      email: item.email || "",
      phone: item.phone || "",
      address: item.address || "",
      category: item.category || "General",
      archived: item.archived || false,
    }));
    setSuppliers(mappedSuppliers);

    setLoading(false);
  }

  useEffect(() => {
    fetchData();
  }, []);

  // Clear selections when tab changes
  useEffect(() => {
    setSelectedIds([]);
    setShowProductForm(false);
    setShowMaterialForm(false);
    setShowSupplierForm(false);
    setValidationError(null);
  }, [activeTab]);

  // --- Helpers: Sort & Filter ---
  const requestSort = (key: SortKey, config: any, setConfig: any) => {
    let direction: "asc" | "desc" = "asc";
    if (config.key === key && config.direction === "asc") {
      direction = "desc";
    }
    setConfig({ key, direction });
  };

  const getSortIcon = (columnKey: SortKey, config: any) => {
    if (config.key !== columnKey)
      return <ArrowUpDown className="ml-2 h-4 w-4" />;
    return config.direction === "asc" ? (
      <ArrowUp className="ml-2 h-4 w-4" />
    ) : (
      <ArrowDown className="ml-2 h-4 w-4" />
    );
  };

  const getHeaderTitle = () => {
    switch (activeTab) {
      case "products":
        return "Products Inventory";
      case "materials":
        return "Material Inventory";
      case "suppliers":
        return "Supplier Directory";
      default:
        return "Inventory Management";
    }
  };

  // --- Products Logic ---
  const distinctProductCategories = useMemo(() => {
    const cats = new Set(items.map((i) => i.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [items]);

  const filteredProducts = items.filter((item) => {
    const search = productSearchTerm.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.sku.toLowerCase().includes(search) ||
      item.category.toLowerCase().includes(search);
    const matchesArchive = viewArchivedProducts
      ? item.archived
      : !item.archived;
    const matchesCategory =
      productCategoryFilter === "all" ||
      item.category === productCategoryFilter;
    return matchesSearch && matchesArchive && matchesCategory;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let aValue: any = "";
    let bValue: any = "";
    if (productSortConfig.key === "total_value") {
      aValue = a.quantity * a.price;
      bValue = b.quantity * b.price;
    } else {
      aValue = a[productSortConfig.key as keyof InventoryItem] || "";
      bValue = b[productSortConfig.key as keyof InventoryItem] || "";
    }
    if (aValue < bValue) return productSortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue) return productSortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  // --- Materials Logic ---
  const distinctMaterialCategories = useMemo(() => {
    const cats = new Set(materials.map((m) => m.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [materials]);

  const filteredMaterials = materials.filter((item) => {
    const search = materialSearchTerm.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      (item.supplier && item.supplier.toLowerCase().includes(search)) ||
      item.category.toLowerCase().includes(search);
    const matchesArchive = viewArchivedMaterials
      ? item.archived
      : !item.archived;
    const matchesCategory =
      materialCategoryFilter === "all" ||
      item.category === materialCategoryFilter;
    return matchesSearch && matchesArchive && matchesCategory;
  });

  const sortedMaterials = [...filteredMaterials].sort((a, b) => {
    let aValue: any = "";
    let bValue: any = "";
    if (materialSortConfig.key === "total_value") {
      aValue = a.quantity * a.cost;
      bValue = b.quantity * b.cost;
    } else {
      aValue = a[materialSortConfig.key as keyof MaterialItem] || "";
      bValue = b[materialSortConfig.key as keyof MaterialItem] || "";
    }
    if (aValue < bValue)
      return materialSortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue)
      return materialSortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  // --- Suppliers Logic ---
  const distinctSupplierCategories = useMemo(() => {
    const cats = new Set(suppliers.map((s) => s.category).filter(Boolean));
    return Array.from(cats).sort();
  }, [suppliers]);

  const filteredSuppliers = suppliers.filter((item) => {
    const search = supplierSearchTerm.toLowerCase();
    const matchesSearch =
      item.name.toLowerCase().includes(search) ||
      item.contact_person.toLowerCase().includes(search) ||
      item.email.toLowerCase().includes(search);
    const matchesArchive = viewArchivedSuppliers
      ? item.archived
      : !item.archived;
    return matchesSearch && matchesArchive;
  });

  const sortedSuppliers = [...filteredSuppliers].sort((a, b) => {
    let aValue: any = a[supplierSortConfig.key as keyof SupplierItem] || "";
    let bValue: any = b[supplierSortConfig.key as keyof SupplierItem] || "";
    if (aValue < bValue)
      return supplierSortConfig.direction === "asc" ? -1 : 1;
    if (aValue > bValue)
      return supplierSortConfig.direction === "asc" ? 1 : -1;
    return 0;
  });

  // --- Selection Logic ---
  const handleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id],
    );
  };
  const handleSelectAll = (ids: string[]) => setSelectedIds(ids);
  const handleUnselectAll = () => setSelectedIds([]);

  // --- Action Handlers ---
  const initiateAction = (
    ids: string[],
    type: "archive" | "unarchive" | "delete",
  ) => {
    setAlertConfig({ isOpen: true, ids, type });
  };

  const handleConfirmAction = async () => {
    const { ids, type } = alertConfig;
    if (ids.length === 0 || !type) return;

    let setState: any = null;

    if (activeTab === "products") {
      setState = setItems;
    } else if (activeTab === "materials") {
      setState = setMaterials;
    } else {
      setState = setSuppliers;
    }

    if (type === "delete") {
      setState((prev: any) =>
        prev.filter((item: any) => !ids.includes(item.id)),
      );
    } else {
      const archived = type === "archive";
      setState((prev: any) =>
        prev.map((item: any) =>
          ids.includes(item.id) ? { ...item, archived } : item,
        ),
      );
    }
    setAlertConfig({ isOpen: false, ids: [], type: null });
    setSelectedIds([]);
  };

  // --- Product Form Handlers ---
  const resetProductForm = () => {
    setProductFormData({
      name: "",
      sku: "",
      quantity: "",
      unit: "pcs",
      min_stock: "",
      price: "",
      category: "",
    });
    setEditingProductId(null);
    setShowProductForm(false);
    setValidationError(null);
  };

  const handleSaveProduct = async () => {
    setValidationError(null);
    if (!productFormData.name.trim() || !productFormData.sku.trim()) {
      setValidationError("Product Name and SKU are required.");
      return;
    }
    const payload = {
      name: productFormData.name,
      sku: productFormData.sku,
      quantity: Number(productFormData.quantity) || 0,
      unit: productFormData.unit || "pcs",
      min_stock: Number(productFormData.min_stock) || 10,
      price: Number(productFormData.price) || 0,
      category: productFormData.category || "General",
    };

    if (editingProductId) {
      setItems((prev) =>
        prev.map((i) =>
          i.id === editingProductId ? { ...i, ...payload } : i,
        ),
      );
    } else {
      const newItem: InventoryItem = {
        ...payload,
        id: Date.now().toString(),
        archived: false,
      };
      setItems((prev) => [newItem, ...prev]);
    }
    resetProductForm();
  };

  // --- Material Form Handlers ---
  const resetMaterialForm = () => {
    setMaterialFormData({
      name: "",
      quantity: "",
      unit: "pcs",
      supplier: "",
      cost: "",
      expiry_date: "",
      category: "",
      min_stock: "10",
    });
    setEditingMaterialId(null);
    setShowMaterialForm(false);
    setValidationError(null);
  };

  const handleSaveMaterial = async () => {
    setValidationError(null);
    if (!materialFormData.name.trim()) {
      setValidationError("Material Name is required.");
      return;
    }
    const generatedSku = `MAT-${Date.now()}`;
    const payload = {
      name: materialFormData.name,
      sku: generatedSku,
      quantity: Number(materialFormData.quantity) || 0,
      unit: materialFormData.unit || "pcs",
      supplier: materialFormData.supplier || "",
      cost: Number(materialFormData.cost) || 0,
      expiry_date: materialFormData.expiry_date || null,
      category: materialFormData.category || "General",
      min_stock: Number(materialFormData.min_stock) || 10,
    };

    const updatePayload = { ...payload };
    // @ts-ignore
    delete updatePayload.sku;

    if (editingMaterialId) {
      setMaterials((prev) =>
        prev.map((m) =>
          m.id === editingMaterialId ? { ...m, ...updatePayload } : m,
        ),
      );
    } else {
      const newItem: MaterialItem = {
        ...payload,
        id: Date.now().toString(),
        archived: false,
      };
      setMaterials((prev) => [newItem, ...prev]);
    }
    resetMaterialForm();
  };

  const handleEditMaterial = (item: MaterialItem) => {
    setEditingMaterialId(item.id);
    setMaterialFormData({
      name: item.name,
      quantity: item.quantity.toString(),
      unit: item.unit,
      supplier: item.supplier || "",
      cost: item.cost.toString(),
      expiry_date: item.expiry_date || "",
      category: item.category,
      min_stock: item.min_stock.toString(),
    });
    setShowMaterialForm(true);
  };

  const handleDuplicateMaterial = (item: MaterialItem) => {
    setEditingMaterialId(null);
    setMaterialFormData({
      name: `${item.name} (Copy)`,
      quantity: item.quantity.toString(),
      unit: item.unit,
      supplier: item.supplier || "",
      cost: item.cost.toString(),
      expiry_date: item.expiry_date || "",
      category: item.category,
      min_stock: item.min_stock.toString(),
    });
    setShowMaterialForm(true);
  };

  // --- Supplier Form Handlers ---
  const resetSupplierForm = () => {
    setSupplierFormData({
      name: "",
      contact_person: "",
      email: "",
      phone: "",
      address: "",
      category: "",
    });
    setEditingSupplierId(null);
    setShowSupplierForm(false);
    setValidationError(null);
  };

  const handleSaveSupplier = async () => {
    setValidationError(null);
    if (!supplierFormData.name.trim()) {
      setValidationError("Company Name is required.");
      return;
    }
    const payload = { ...supplierFormData };

    if (editingSupplierId) {
      setSuppliers((prev) =>
        prev.map((s) => (s.id === editingSupplierId ? { ...s, ...payload } : s)),
      );
    } else {
      const newItem: SupplierItem = {
        ...payload,
        id: Date.now().toString(),
        archived: false,
      };
      setSuppliers((prev) => [newItem, ...prev]);
    }
    resetSupplierForm();
  };

  // --- Update Quantity ---
  const handleUpdateQuantity = async (
    id: string,
    currentQty: number,
    delta: number,
    isProduct: boolean,
  ) => {
    const newQty = Math.max(0, currentQty + delta);
    const setState = isProduct ? setItems : setMaterials;

    setState((prev: any) =>
      prev.map((item: any) =>
        item.id === id ? { ...item, quantity: newQty } : item,
      ),
    );
  };

  // --- CRUD/UI Triggers ---
  const handleDuplicate = (item: any, type: Tab) => {
    if (type === "products") {
      setEditingProductId(null);
      setProductFormData({
        name: `${item.name} (Copy)`,
        sku: `${item.sku}-COPY`,
        quantity: item.quantity.toString(),
        unit: item.unit || "pcs",
        min_stock: item.min_stock.toString(),
        price: item.price.toString(),
        category: item.category,
      });
      setShowProductForm(true);
    } else if (type === "materials") {
      handleDuplicateMaterial(item);
    } else {
      setEditingSupplierId(null);
      setSupplierFormData({
        ...item,
        name: `${item.name} (Copy)`,
      });
      setShowSupplierForm(true);
    }
  };

  const handleEdit = (item: any, type: Tab) => {
    if (type === "products") {
      setEditingProductId(item.id);
      setProductFormData({
        name: item.name,
        sku: item.sku,
        quantity: item.quantity.toString(),
        unit: item.unit || "pcs",
        min_stock: item.min_stock.toString(),
        price: item.price.toString(),
        category: item.category,
      });
      setShowProductForm(true);
    } else if (type === "materials") {
      handleEditMaterial(item);
    } else {
      setEditingSupplierId(item.id);
      setSupplierFormData({
        name: item.name,
        contact_person: item.contact_person,
        email: item.email,
        phone: item.phone,
        address: item.address,
        category: item.category,
      });
      setShowSupplierForm(true);
    }
  };

  // --- Stats ---
  const pStats = {
    low: items.filter((i) => !i.archived && i.quantity < i.min_stock).length,
    value: items
      .filter((i) => !i.archived)
      .reduce((sum, i) => sum + i.quantity * i.price, 0),
    count: items.filter((i) => !i.archived).length,
  };

  const mStats = {
    low: materials.reduce((total, i) => {
      if (i.archived) return total;
      let alerts = 0;
      if (i.quantity < i.min_stock) alerts++;
      if (i.expiry_date) {
        const expiryDate = new Date(i.expiry_date);
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        expiryDate.setHours(0, 0, 0, 0);
        const diffTime = expiryDate.getTime() - today.getTime();
        const daysUntil = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (daysUntil <= 30) alerts++;
      }
      return total + alerts;
    }, 0),
    value: materials
      .filter((i) => !i.archived)
      .reduce((sum, i) => sum + i.quantity * i.cost, 0),
    count: materials.filter((i) => !i.archived).length,
  };

  const sStats = {
    count: suppliers.filter((s) => !s.archived).length,
    categories: new Set(
      suppliers.filter((s) => !s.archived).map((s) => s.category),
    ).size,
  };

  let lastCategory = "";

  if (loading)
    return (
      <div className="p-8 flex justify-center">
        <Loader2 className="animate-spin" />
      </div>
    );

  return (
    <motion.div
      className="h-screen flex flex-col p-8 overflow-hidden relative"
      initial="hidden"
      animate="visible"
      variants={containerVariants}
    >
      {/* 1. Header */}
      <div className="mb-4 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div>
          <h1 className="text-3xl font-bold">{getHeaderTitle()}</h1>
        </div>
        <Button
          onClick={() => {
            if (activeTab === "products") {
              resetProductForm();
              setShowProductForm(true);
            } else if (activeTab === "materials") {
              resetMaterialForm();
              setShowMaterialForm(true);
            } else {
              resetSupplierForm();
              setShowSupplierForm(true);
            }
          }}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          New{" "}
          {activeTab === "products"
            ? "Product"
            : activeTab === "materials"
              ? "Material"
              : "Supplier"}
        </Button>
      </div>

      {/* 2. Tabs */}
      <div className="mb-4 flex gap-4  overflow-x-auto shrink-0">
        <button
          onClick={() => setActiveTab("products")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "products"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Package className="w-4 h-4 inline mr-2" />
          Products
          {pStats.low > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {pStats.low}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("materials")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "materials"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Container className="w-4 h-4 inline mr-2" />
          Materials
          {mStats.low > 0 && (
            <span className="ml-2 flex h-5 w-5 items-center justify-center rounded-full bg-red-100 text-xs font-bold text-red-600">
              {mStats.low}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab("suppliers")}
          className={`pb-3 px-2 font-medium transition-colors flex items-center whitespace-nowrap ${
            activeTab === "suppliers"
              ? "border-b-2 border-primary text-primary"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          <Truck className="w-4 h-4 inline mr-2" />
          Suppliers
        </button>
      </div>

      <AnimatePresence mode="wait">
        {/* === PRODUCTS TAB === */}
        {activeTab === "products" && (
          <motion.div
            key="products"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Total Products
                      </p>
                      <p className="text-lg font-bold leading-none mt-0.5">
                        {pStats.count}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-primary/10 flex items-center justify-center">
                      <Package className="h-3 w-3 text-primary" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Inventory Value
                      </p>
                      <p className="text-lg font-bold text-green-600 leading-none mt-0.5">
                        ₱{pStats.value.toLocaleString()}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                      <DollarSign className="h-3 w-3 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Active Alerts
                      </p>
                      <p className="text-lg font-bold text-red-600 leading-none mt-0.5">
                        {pStats.low}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center">
                      <AlertTriangle className="h-3 w-3 text-red-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Product Table */}
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                {/* Search & Action Bar Inside Card */}
                <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search products..."
                      value={productSearchTerm}
                      onChange={(e) => setProductSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <AnimatePresence>
                      {selectedIds.length > 0 && (
                        <motion.div
                          layout
                          initial={{ width: 0, opacity: 0, x: 20 }}
                          animate={{ width: "auto", opacity: 1, x: 0 }}
                          exit={{ width: 0, opacity: 0, x: 20 }}
                          className="flex items-center gap-2 overflow-hidden mr-2"
                        >
                          {/* Edit & Copy (Leftmost, Sliding In/Out) */}
                          <AnimatePresence>
                            {selectedIds.length === 1 && (
                              <motion.div
                                initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                animate={{
                                  width: "auto",
                                  opacity: 1,
                                  scale: 1,
                                }}
                                exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.2 }}
                                className="flex items-center gap-2 overflow-hidden"
                              >
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = items.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item) handleEdit(item, "products");
                                  }}
                                  className="gap-2"
                                >
                                  <Edit2 className="w-4 h-4" /> Edit
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = items.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item) handleDuplicate(item, "products");
                                  }}
                                  className="gap-2"
                                >
                                  <Copy className="w-4 h-4" /> Copy
                                </Button>
                                <div className="h-6 w-px bg-border mx-2" />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              initiateAction(
                                selectedIds,
                                viewArchivedProducts ? "unarchive" : "archive",
                              )
                            }
                            className="gap-2"
                          >
                            <Archive className="w-4 h-4" />{" "}
                            {viewArchivedProducts ? "Unarchive" : "Archive"}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              initiateAction(selectedIds, "delete")
                            }
                            className="gap-2"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </Button>
                          <div className="h-6 w-px bg-border mx-2" />
                          <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                            {selectedIds.length} Selected
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setViewArchivedProducts(!viewArchivedProducts)
                            }
                            className={
                              viewArchivedProducts
                                ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
                                : ""
                            }
                          >
                            <Archive
                              className={`w-4 h-4 ${viewArchivedProducts ? "text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`}
                            />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {viewArchivedProducts
                              ? "View Active"
                              : "View Archived"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button variant="ghost" size="icon" onClick={fetchData}>
                      <RefreshCw className="w-4 h-4" />
                    </Button>

                    <select
                      value={productCategoryFilter}
                      onChange={(e) => setProductCategoryFilter(e.target.value)}
                      className="h-9 px-3 py-1 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="all">All Categories</option>
                      {distinctProductCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <CardContent className="flex-1 p-0 overflow-hidden relative">
                  <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                    <Table>
                      <TableHeader>
                        <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                          <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              className="accent-primary h-4 w-4 rounded border-gray-300"
                              checked={
                                sortedProducts.length > 0 &&
                                selectedIds.length === sortedProducts.length
                              }
                              onChange={() =>
                                selectedIds.length === sortedProducts.length
                                  ? handleUnselectAll()
                                  : handleSelectAll(
                                      sortedProducts.map((i) => i.id),
                                    )
                              }
                            />
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "name",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Name {getSortIcon("name", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "sku",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              SKU {getSortIcon("sku", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "quantity",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Qty {getSortIcon("quantity", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "unit",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Unit {getSortIcon("unit", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "min_stock",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Min Stock{" "}
                              {getSortIcon("min_stock", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "price",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Cost per unit
                              {getSortIcon("price", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "total_value",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Value{" "}
                              {getSortIcon("total_value", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "category",
                                  productSortConfig,
                                  setProductSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Category{" "}
                              {getSortIcon("category", productSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {sortedProducts.map((item) => {
                            const isSelected = selectedIds.includes(item.id);
                            const isCategorySort =
                              productSortConfig.key === "category";
                            const showDivider =
                              isCategorySort && item.category !== lastCategory;
                            if (isCategorySort) lastCategory = item.category;

                            return (
                              <Fragment key={item.id}>
                                {showDivider && (
                                  <TableRow
                                    className="bg-muted/50 hover:bg-muted/50"
                                    key={`divider-${item.category}`}
                                  >
                                    <TableCell
                                      colSpan={10}
                                      className="py-2 pl-4"
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2 font-bold text-primary">
                                          <Tag className="w-4 h-4" />
                                          {item.category}
                                        </div>
                                        <div className="h-px bg-border flex-1 opacity-50" />
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )}
                                <motion.tr
                                  layout
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  onClick={() => handleEdit(item, "products")}
                                  className={`border-b cursor-pointer ${
                                    isSelected
                                      ? "bg-primary/5"
                                      : "hover:bg-muted/50"
                                  }`}
                                >
                                  <TableCell className="py-1 pl-4">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={() => handleSelect(item.id)}
                                      className="accent-primary h-4 w-4 rounded border-gray-300"
                                    />
                                  </TableCell>
                                  <TableCell className="font-medium py-1 px-2 text-left whitespace-nowrap">
                                    {item.name}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    {item.sku}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateQuantity(
                                            item.id,
                                            item.quantity,
                                            -1,
                                            true,
                                          );
                                        }}
                                        className="px-2 bg-destructive/10 text-destructive rounded"
                                      >
                                        -
                                      </button>
                                      <span className="w-8 text-center">
                                        {item.quantity}
                                      </span>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateQuantity(
                                            item.id,
                                            item.quantity,
                                            1,
                                            true,
                                          );
                                        }}
                                        className="px-2 bg-primary/10 text-primary rounded"
                                      >
                                        +
                                      </button>
                                      {item.quantity < item.min_stock && (
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger>
                                              <AlertCircle className="w-4 h-4 text-red-500" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              Low Stock
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="text-muted-foreground text-sm py-1 px-2 text-center whitespace-nowrap">
                                    {item.unit || "pcs"}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-center whitespace-nowrap">
                                    {item.min_stock}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-center whitespace-nowrap">
                                    ₱{item.price.toFixed(2)}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-center whitespace-nowrap">
                                    ₱
                                    {(
                                      item.quantity * item.price
                                    ).toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    {item.category}
                                  </TableCell>
                                  <TableCell />
                                </motion.tr>
                              </Fragment>
                            );
                          })}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {/* === MATERIALS TAB === */}
        {activeTab === "materials" && (
          <motion.div
            key="materials"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4 shrink-0">
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Total Materials
                      </p>
                      <p className="text-lg font-bold leading-none mt-0.5">
                        {mStats.count}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                      <Container className="h-3 w-3 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Material Value
                      </p>
                      <p className="text-lg font-bold text-green-600 leading-none mt-0.5">
                        ₱{mStats.value.toLocaleString()}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-green-100 flex items-center justify-center">
                      <DollarSign className="h-3 w-3 text-green-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Active Alerts
                      </p>
                      <p className="text-lg font-bold text-red-600 leading-none mt-0.5">
                        {mStats.low}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-red-100 flex items-center justify-center">
                      <AlertTriangle className="h-3 w-3 text-red-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Material Table */}
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0 "
            >
              <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                {/* Search & Action Bar Inside Card (Updated to match Products) */}
                <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search materials..."
                      value={materialSearchTerm}
                      onChange={(e) => setMaterialSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <AnimatePresence>
                      {selectedIds.length > 0 && (
                        <motion.div
                          layout
                          initial={{ width: 0, opacity: 0, x: 20 }}
                          animate={{ width: "auto", opacity: 1, x: 0 }}
                          exit={{ width: 0, opacity: 0, x: 20 }}
                          className="flex items-center gap-2 overflow-hidden mr-2"
                        >
                          {/* Edit & Copy (Leftmost, Sliding In/Out) */}
                          <AnimatePresence>
                            {selectedIds.length === 1 && (
                              <motion.div
                                initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                animate={{
                                  width: "auto",
                                  opacity: 1,
                                  scale: 1,
                                }}
                                exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.2 }}
                                className="flex items-center gap-2 overflow-hidden"
                              >
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = materials.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item) handleEdit(item, "materials");
                                  }}
                                  className="gap-2"
                                >
                                  <Edit2 className="w-4 h-4" /> Edit
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = materials.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item)
                                      handleDuplicate(item, "materials");
                                  }}
                                  className="gap-2"
                                >
                                  <Copy className="w-4 h-4" /> Copy
                                </Button>
                                <div className="h-6 w-px bg-border mx-2" />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              initiateAction(
                                selectedIds,
                                viewArchivedMaterials ? "unarchive" : "archive",
                              )
                            }
                            className="gap-2"
                          >
                            <Archive className="w-4 h-4" />{" "}
                            {viewArchivedMaterials ? "Unarchive" : "Archive"}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              initiateAction(selectedIds, "delete")
                            }
                            className="gap-2"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </Button>
                          <div className="h-6 w-px bg-border mx-2" />
                          <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                            {selectedIds.length} Selected
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setViewArchivedMaterials(!viewArchivedMaterials)
                            }
                            className={
                              viewArchivedMaterials
                                ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
                                : ""
                            }
                          >
                            <Archive
                              className={`w-4 h-4 ${viewArchivedMaterials ? "text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`}
                            />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {viewArchivedMaterials
                              ? "View Active"
                              : "View Archived"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button variant="ghost" size="icon" onClick={fetchData}>
                      <RefreshCw className="w-4 h-4" />
                    </Button>

                    <select
                      value={materialCategoryFilter}
                      onChange={(e) =>
                        setMaterialCategoryFilter(e.target.value)
                      }
                      className="h-9 px-3 py-1 rounded-md border bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    >
                      <option value="all">All Categories</option>
                      {distinctMaterialCategories.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <CardContent className="flex-1 p-0 overflow-hidden relative">
                  <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                    <Table>
                      <TableHeader>
                        <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                          <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              className="accent-primary h-4 w-4 rounded border-gray-300"
                              checked={
                                sortedMaterials.length > 0 &&
                                selectedIds.length === sortedMaterials.length
                              }
                              onChange={() =>
                                selectedIds.length === sortedMaterials.length
                                  ? handleUnselectAll()
                                  : handleSelectAll(
                                      sortedMaterials.map((i) => i.id),
                                    )
                              }
                            />
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "name",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Material Name{" "}
                              {getSortIcon("name", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "supplier",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Supplier{" "}
                              {getSortIcon("supplier", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "quantity",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Quantity{" "}
                              {getSortIcon("quantity", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "min_stock",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Min Stock{" "}
                              {getSortIcon("min_stock", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "unit",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Unit {getSortIcon("unit", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "cost",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Cost per unit{" "}
                              {getSortIcon("cost", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap text-left">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "total_value",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start w-full hover:bg-transparent"
                            >
                              Value{" "}
                              {getSortIcon("total_value", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "expiry_date",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Expiry date{" "}
                              {getSortIcon("expiry_date", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "category",
                                  materialSortConfig,
                                  setMaterialSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Category{" "}
                              {getSortIcon("category", materialSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {sortedMaterials.map((item) => {
                            const isSelected = selectedIds.includes(item.id);
                            const isCategorySort =
                              materialSortConfig.key === "category";
                            const showDivider =
                              isCategorySort && item.category !== lastCategory;
                            if (isCategorySort) lastCategory = item.category;

                            return (
                              <Fragment key={item.id}>
                                {showDivider && (
                                  <TableRow
                                    className="bg-muted/50 hover:bg-muted/50"
                                    key={`divider-${item.category}`}
                                  >
                                    <TableCell
                                      colSpan={11}
                                      className="py-2 pl-4"
                                    >
                                      <div className="flex items-center gap-3">
                                        <div className="flex items-center gap-2 font-bold text-primary">
                                          <Tag className="w-4 h-4" />
                                          {item.category}
                                        </div>
                                        <div className="h-px bg-border flex-1 opacity-50" />
                                      </div>
                                    </TableCell>
                                  </TableRow>
                                )}
                                <motion.tr
                                  layout
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  onClick={() => handleEdit(item, "materials")}
                                  className={`border-b cursor-pointer ${
                                    isSelected
                                      ? "bg-primary/5"
                                      : "hover:bg-muted/50"
                                  }`}
                                >
                                  <TableCell className="py-1 pl-4">
                                    <input
                                      type="checkbox"
                                      checked={isSelected}
                                      onClick={(e) => e.stopPropagation()}
                                      onChange={() => handleSelect(item.id)}
                                      className="accent-primary h-4 w-4 rounded border-gray-300"
                                    />
                                  </TableCell>
                                  <TableCell className="font-medium py-1 px-2 text-left whitespace-nowrap">
                                    {item.name}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    {item.supplier || "-"}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateQuantity(
                                            item.id,
                                            item.quantity,
                                            -1,
                                            false,
                                          );
                                        }}
                                        className="px-2 bg-destructive/10 text-destructive rounded"
                                      >
                                        -
                                      </button>
                                      <span className="w-8 text-center">
                                        {item.quantity}
                                      </span>
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleUpdateQuantity(
                                            item.id,
                                            item.quantity,
                                            1,
                                            false,
                                          );
                                        }}
                                        className="px-2 bg-primary/10 text-primary rounded"
                                      >
                                        +
                                      </button>
                                      {item.quantity < item.min_stock && (
                                        <TooltipProvider>
                                          <Tooltip>
                                            <TooltipTrigger>
                                              <AlertCircle className="w-4 h-4 text-red-500" />
                                            </TooltipTrigger>
                                            <TooltipContent>
                                              Low Stock
                                            </TooltipContent>
                                          </Tooltip>
                                        </TooltipProvider>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    {item.min_stock}
                                  </TableCell>
                                  <TableCell className="text-muted-foreground text-sm py-1 px-2 text-left whitespace-nowrap">
                                    {item.unit}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    ₱{item.cost.toFixed(2)}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    ₱
                                    {(
                                      item.quantity * item.cost
                                    ).toLocaleString(undefined, {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    <div className="flex items-center gap-2">
                                      <span>
                                        {item.expiry_date
                                          ? (() => {
                                              const d = new Date(item.expiry_date);
                                              const day = d.getDate().toString().padStart(2, "0");
                                              const month = d.toLocaleString("en-US", { month: "short" });
                                              const year = d.getFullYear();
                                              return `${day} ${month} ${year}`;
                                            })()
                                          : "-"}
                                      </span>
                                      {(() => {
                                        if (!item.expiry_date) return null;
                                        const expiryDate = new Date(
                                          item.expiry_date,
                                        );
                                        const today = new Date();
                                        today.setHours(0, 0, 0, 0); // Normalize today
                                        expiryDate.setHours(0, 0, 0, 0);

                                        const diffTime =
                                          expiryDate.getTime() -
                                          today.getTime();
                                        const daysUntil = Math.ceil(
                                          diffTime / (1000 * 60 * 60 * 24),
                                        );

                                        if (daysUntil <= 0) {
                                          return (
                                            <TooltipProvider>
                                              <Tooltip>
                                                <TooltipTrigger>
                                                  <AlertCircle className="w-4 h-4 text-red-500" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                  Expired / Due Today
                                                </TooltipContent>
                                              </Tooltip>
                                            </TooltipProvider>
                                          );
                                        } else if (daysUntil <= 30) {
                                          return (
                                            <TooltipProvider>
                                              <Tooltip>
                                                <TooltipTrigger>
                                                  <AlertCircle className="w-4 h-4 text-yellow-500" />
                                                </TooltipTrigger>
                                                <TooltipContent>
                                                  Expiring Soon ({daysUntil}{" "}
                                                  days)
                                                </TooltipContent>
                                              </Tooltip>
                                            </TooltipProvider>
                                          );
                                        }
                                        return null;
                                      })()}
                                    </div>
                                  </TableCell>
                                  <TableCell className="py-1 px-2 text-left whitespace-nowrap">
                                    {item.category}
                                  </TableCell>
                                  <TableCell />
                                </motion.tr>
                              </Fragment>
                            );
                          })}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}

        {/* === SUPPLIERS TAB === */}
        {activeTab === "suppliers" && (
          <motion.div
            key="suppliers"
            variants={tabVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex flex-col flex-1 min-h-0"
          >
            {/* Stats */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 shrink-0">
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Total Suppliers
                      </p>
                      <p className="text-lg font-bold leading-none mt-0.5">
                        {sStats.count}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-orange-100 flex items-center justify-center">
                      <Truck className="h-3 w-3 text-orange-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
              <motion.div variants={itemVariants}>
                <Card>
                  <CardContent className="px-4 py-0.1 flex items-center justify-between">
                    <div className="flex flex-col justify-center">
                      <p className="text-xs font-medium text-muted-foreground leading-tight">
                        Active Categories
                      </p>
                      <p className="text-lg font-bold leading-none mt-0.5">
                        {sStats.categories}
                      </p>
                    </div>
                    <div className="h-6 w-6 rounded-full bg-blue-100 flex items-center justify-center">
                      <Tag className="h-3 w-3 text-blue-600" />
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            </div>

            {/* Supplier Table */}
            <motion.div
              variants={itemVariants}
              className="flex-1 flex flex-col min-h-0"
            >
              <Card className="flex flex-col flex-1 border-primary/20 shadow-sm overflow-hidden gap-0 py-1.5">
                {/* Search & Action Bar Inside Card (Updated to match Products) */}
                <div className="px-4 py-2 flex flex-col md:flex-row gap-4 justify-between items-center shrink-0 border-b">
                  <div className="relative w-full md:w-72">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="Search suppliers..."
                      value={supplierSearchTerm}
                      onChange={(e) => setSupplierSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-4 py-2 border rounded-lg bg-background text-sm"
                    />
                  </div>
                  <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                    <AnimatePresence>
                      {selectedIds.length > 0 && (
                        <motion.div
                          layout
                          initial={{ width: 0, opacity: 0, x: 20 }}
                          animate={{ width: "auto", opacity: 1, x: 0 }}
                          exit={{ width: 0, opacity: 0, x: 20 }}
                          className="flex items-center gap-2 overflow-hidden mr-2"
                        >
                          {/* Edit & Copy (Leftmost, Sliding In/Out) */}
                          <AnimatePresence>
                            {selectedIds.length === 1 && (
                              <motion.div
                                initial={{ width: 0, opacity: 0, scale: 0.9 }}
                                animate={{
                                  width: "auto",
                                  opacity: 1,
                                  scale: 1,
                                }}
                                exit={{ width: 0, opacity: 0, scale: 0.9 }}
                                transition={{ duration: 0.2 }}
                                className="flex items-center gap-2 overflow-hidden"
                              >
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = suppliers.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item) handleEdit(item, "suppliers");
                                  }}
                                  className="gap-2"
                                >
                                  <Edit2 className="w-4 h-4" /> Edit
                                </Button>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => {
                                    const item = suppliers.find(
                                      (i) => i.id === selectedIds[0],
                                    );
                                    if (item)
                                      handleDuplicate(item, "suppliers");
                                  }}
                                  className="gap-2"
                                >
                                  <Copy className="w-4 h-4" /> Copy
                                </Button>
                                <div className="h-6 w-px bg-border mx-2" />
                              </motion.div>
                            )}
                          </AnimatePresence>

                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() =>
                              initiateAction(
                                selectedIds,
                                viewArchivedSuppliers ? "unarchive" : "archive",
                              )
                            }
                            className="gap-2"
                          >
                            <Archive className="w-4 h-4" />{" "}
                            {viewArchivedSuppliers ? "Unarchive" : "Archive"}
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() =>
                              initiateAction(selectedIds, "delete")
                            }
                            className="gap-2"
                          >
                            <Trash2 className="w-4 h-4" /> Delete
                          </Button>
                          <div className="h-6 w-px bg-border mx-2" />
                          <span className="text-sm text-muted-foreground mr-2 whitespace-nowrap">
                            {selectedIds.length} Selected
                          </span>
                        </motion.div>
                      )}
                    </AnimatePresence>

                    <TooltipProvider>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() =>
                              setViewArchivedSuppliers(!viewArchivedSuppliers)
                            }
                            className={
                              viewArchivedSuppliers
                                ? "bg-amber-100 text-amber-900 hover:bg-amber-200 dark:bg-amber-900 dark:text-amber-100 dark:hover:bg-amber-800"
                                : ""
                            }
                          >
                            <Archive
                              className={`w-4 h-4 ${viewArchivedSuppliers ? "text-amber-900 dark:text-amber-100" : "text-muted-foreground"}`}
                            />
                          </Button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>
                            {viewArchivedSuppliers
                              ? "View Active"
                              : "View Archived"}
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>

                    <Button variant="ghost" size="icon" onClick={fetchData}>
                      <RefreshCw className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                <CardContent className="flex-1 p-0 overflow-hidden relative">
                  <div className="h-full overflow-y-auto overflow-x-auto [&::-webkit-scrollbar]:w-0 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:bg-muted-foreground/30 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-muted-foreground/50">
                    <Table>
                      <TableHeader>
                        <TableRow className="sticky top-0 z-20 bg-card shadow-sm hover:bg-card">
                          <TableHead className="w-12 py-1 pl-4 whitespace-nowrap">
                            <input
                              type="checkbox"
                              className="accent-primary h-4 w-4 rounded border-gray-300"
                              checked={
                                sortedSuppliers.length > 0 &&
                                selectedIds.length === sortedSuppliers.length
                              }
                              onChange={() =>
                                selectedIds.length === sortedSuppliers.length
                                  ? handleUnselectAll()
                                  : handleSelectAll(
                                      sortedSuppliers.map((s) => s.id),
                                    )
                              }
                            />
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            <Button
                              variant="ghost"
                              onClick={() =>
                                requestSort(
                                  "name",
                                  supplierSortConfig,
                                  setSupplierSortConfig,
                                )
                              }
                              className="px-0 font-bold flex items-center justify-start hover:bg-transparent"
                            >
                              Company {getSortIcon("name", supplierSortConfig)}
                            </Button>
                          </TableHead>
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            Contact Person
                          </TableHead>

                          {/* KEPT w-[1%] for compactness, ensuring column is only as wide as content */}
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            Contact Info
                          </TableHead>

                          {/* KEPT w-[1%] for compactness */}
                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            Address
                          </TableHead>

                          <TableHead className="py-1 px-2 w-[1%] whitespace-nowrap">
                            Category
                          </TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        <AnimatePresence mode="popLayout">
                          {sortedSuppliers.map((item) => {
                            const isSelected = selectedIds.includes(item.id);
                            return (
                              <motion.tr
                                key={item.id}
                                layout
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => handleEdit(item, "suppliers")}
                                className={`border-b cursor-pointer ${
                                  isSelected
                                    ? "bg-primary/5"
                                    : "hover:bg-muted/50"
                                }`}
                              >
                                <TableCell className="py-1 pl-4">
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => handleSelect(item.id)}
                                    className="accent-primary h-4 w-4 rounded border-gray-300"
                                  />
                                </TableCell>
                                <TableCell className="font-medium py-1 px-2 text-left whitespace-nowrap">
                                  {item.name}
                                </TableCell>
                                <TableCell className="py-1 px-2 whitespace-nowrap">
                                  <div className="flex items-center gap-2">
                                    <Users className="w-3 h-3 text-muted-foreground" />
                                    {item.contact_person}
                                  </div>
                                </TableCell>

                                {/* ADDED whitespace-nowrap to parent. This pushes the w-[1%] header to expand to fit this content exactly. */}
                                <TableCell className="py-1 px-2 whitespace-nowrap">
                                  <div className="flex flex-col text-sm">
                                    {item.email && (
                                      <div className="flex items-center gap-1 text-muted-foreground">
                                        <Mail className="w-3 h-3" />{" "}
                                        {item.email}
                                      </div>
                                    )}
                                    {item.phone && (
                                      <div className="flex items-center gap-1 text-muted-foreground">
                                        <Phone className="w-3 h-3" />{" "}
                                        {item.phone}
                                      </div>
                                    )}
                                  </div>
                                </TableCell>

                                {/* ADDED whitespace-nowrap. REMOVED truncate and max-w-37.5. */}
                                <TableCell className="py-1 px-2 whitespace-nowrap">
                                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <MapPin className="w-3 h-3 shrink-0" />
                                    <span>{item.address}</span>
                                  </div>
                                </TableCell>

                                <TableCell className="py-1 px-2 whitespace-nowrap">
                                  <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-secondary text-secondary-foreground">
                                    {item.category}
                                  </span>
                                </TableCell>
                                <TableCell />
                              </motion.tr>
                            );
                          })}
                        </AnimatePresence>
                      </TableBody>
                    </Table>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Modal */}
      <AnimatePresence>
        {showProductForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetProductForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg">
                    {editingProductId ? "Edit Product" : "Create New Product"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetProductForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-auto space-y-6 pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Row 1: Product Name (Full Width) */}
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <label className="text-sm font-medium">
                        Product Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={productFormData.name}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            name: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    {/* Row 2: SKU and Category */}
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        SKU <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={productFormData.sku}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            sku: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Category</label>
                      <div
                        className="px-4 py-2 border rounded-lg bg-background cursor-pointer flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                        onClick={() => setIsCategorySelectorOpen(true)}
                      >
                        {productFormData.category ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                            {productFormData.category}
                            <X
                              className="w-3 h-3 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                setProductFormData({
                                  ...productFormData,
                                  category: "",
                                });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <ChevronDown className="ml-auto w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>

                    {/* Row 3: Unit and Quantity */}
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Unit</label>
                      <select
                        value={productFormData.unit}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            unit: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="pcs">Pieces (pcs)</option>
                        <option value="kg">Kilograms (kg)</option>
                        <option value="g">Grams (g)</option>
                        <option value="L">Liters (L)</option>
                        <option value="ml">Milliliters (ml)</option>
                        <option value="m">Meters (m)</option>
                        <option value="cm">Centimeters (cm)</option>
                        <option value="box">Box</option>
                        <option value="pack">Pack</option>
                        <option value="roll">Roll</option>
                        <option value="sack">Sack</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Quantity</label>
                      <input
                        type="number"
                        value={productFormData.quantity}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            quantity: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>

                    {/* Row 4: Min Stock and Price */}
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Min Stock</label>
                      <input
                        type="number"
                        value={productFormData.min_stock}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            min_stock: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Price (₱)</label>
                      <input
                        type="number"
                        value={productFormData.price}
                        onChange={(e) =>
                          setProductFormData({
                            ...productFormData,
                            price: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                  </div>
                </CardContent>
                <div className="px-4 py-4 pb-0 border-t flex items-center justify-between bg-card">
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={handleSaveProduct}
                      className="px-8"
                    >
                      {editingProductId ? "Update" : "Save"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetProductForm}
                    >
                      Cancel
                    </Button>
                  </div>
                  {validationError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium animate-in fade-in slide-in-from-right-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {validationError}
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Material Modal */}
      <AnimatePresence>
        {showMaterialForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetMaterialForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg">
                    {editingMaterialId
                      ? "Edit Material"
                      : "Create New Material"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetMaterialForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-auto space-y-6 pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Material Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={materialFormData.name}
                        onChange={(e) =>
                          setMaterialFormData({
                            ...materialFormData,
                            name: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Unit</label>
                      <select
                        value={materialFormData.unit}
                        onChange={(e) =>
                          setMaterialFormData({
                            ...materialFormData,
                            unit: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg bg-background focus:outline-none focus:ring-2 focus:ring-primary/20"
                      >
                        <option value="pcs">Pieces (pcs)</option>
                        <option value="kg">Kilograms (kg)</option>
                        <option value="g">Grams (g)</option>
                        <option value="L">Liters (L)</option>
                        <option value="ml">Milliliters (ml)</option>
                        <option value="m">Meters (m)</option>
                        <option value="cm">Centimeters (cm)</option>
                        <option value="box">Box</option>
                        <option value="pack">Pack</option>
                        <option value="roll">Roll</option>
                        <option value="sack">Sack</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Quantity</label>
                      <input
                        type="number"
                        value={materialFormData.quantity}
                        onChange={(e) =>
                          setMaterialFormData({
                            ...materialFormData,
                            quantity: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Min Stock</label>
                      <input
                        type="number"
                        value={materialFormData.min_stock}
                        onChange={(e) =>
                          setMaterialFormData({
                            ...materialFormData,
                            min_stock: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Supplier</label>
                      <div
                        className="px-4 py-2 border rounded-lg bg-background cursor-pointer flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                        onClick={() => setIsSupplierSelectorOpen(true)}
                      >
                        {materialFormData.supplier ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                            {materialFormData.supplier}
                            <X
                              className="w-3 h-3 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMaterialFormData({
                                  ...materialFormData,
                                  supplier: "",
                                });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <ChevronDown className="ml-auto w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Cost per unit (₱)
                      </label>
                      <input
                        type="number"
                        value={materialFormData.cost}
                        onChange={(e) =>
                          setMaterialFormData({
                            ...materialFormData,
                            cost: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Expiry Date</label>
                      <div className="relative">
                        <input
                          type="date"
                          value={materialFormData.expiry_date}
                          onChange={(e) =>
                            setMaterialFormData({
                              ...materialFormData,
                              expiry_date: e.target.value,
                            })
                          }
                          className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 w-full pr-8"
                        />
                        {materialFormData.expiry_date && (
                          <button
                            type="button"
                            onClick={() =>
                              setMaterialFormData({
                                ...materialFormData,
                                expiry_date: "",
                              })
                            }
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-red-500 transition-colors"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 relative">
                      <label className="text-sm font-medium">Category</label>
                      <div
                        className="px-4 py-2 border rounded-lg bg-background cursor-pointer flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                        onClick={() => setIsCategorySelectorOpen(true)}
                      >
                        {materialFormData.category ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                            {materialFormData.category}
                            <X
                              className="w-3 h-3 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                setMaterialFormData({
                                  ...materialFormData,
                                  category: "",
                                });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select...
                          </span>
                        )}
                        <ChevronDown className="ml-auto w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="px-4 py-4 pb-0 border-t flex items-center justify-between bg-card">
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={handleSaveMaterial}
                      className="px-8"
                    >
                      {editingMaterialId ? "Update" : "Save"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetMaterialForm}
                    >
                      Cancel
                    </Button>
                  </div>
                  {validationError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium animate-in fade-in slide-in-from-right-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {validationError}
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Supplier Modal */}
      <AnimatePresence>
        {showSupplierForm && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-50 backdrop-blur-sm"
              onClick={resetSupplierForm}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-full max-w-2xl z-50"
            >
              <Card className="border-primary/20 shadow-2xl relative max-h-[90vh] flex flex-col overflow-hidden">
                <CardHeader className="flex flex-row items-center justify-between border-b">
                  <CardTitle className="text-lg">
                    {editingSupplierId
                      ? "Edit Supplier"
                      : "Create New Supplier"}
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 rounded-full"
                    onClick={resetSupplierForm}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                </CardHeader>
                <CardContent className="overflow-y-auto space-y-6 pb-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:'none'] [scrollbar-width:'none']">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Company Name <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={supplierFormData.name}
                        onChange={(e) =>
                          setSupplierFormData({
                            ...supplierFormData,
                            name: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">
                        Contact Person
                      </label>
                      <input
                        type="text"
                        value={supplierFormData.contact_person}
                        onChange={(e) =>
                          setSupplierFormData({
                            ...supplierFormData,
                            contact_person: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Email</label>
                      <input
                        type="email"
                        value={supplierFormData.email}
                        onChange={(e) =>
                          setSupplierFormData({
                            ...supplierFormData,
                            email: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2">
                      <label className="text-sm font-medium">Phone</label>
                      <input
                        type="tel"
                        value={supplierFormData.phone}
                        onChange={(e) =>
                          setSupplierFormData({
                            ...supplierFormData,
                            phone: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2 md:col-span-2">
                      <label className="text-sm font-medium">Address</label>
                      <input
                        type="text"
                        value={supplierFormData.address}
                        onChange={(e) =>
                          setSupplierFormData({
                            ...supplierFormData,
                            address: e.target.value,
                          })
                        }
                        className="px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      />
                    </div>
                    <div className="flex flex-col gap-2 relative md:col-span-2">
                      <label className="text-sm font-medium">
                        Supplies Category
                      </label>
                      <div
                        className="px-4 py-2 border rounded-lg bg-background cursor-pointer flex items-center focus:outline-none focus:ring-2 focus:ring-primary/20"
                        onClick={() => setIsCategorySelectorOpen(true)}
                      >
                        {supplierFormData.category ? (
                          <span className="bg-primary/10 text-primary text-xs px-2 py-1 rounded-md flex items-center gap-1 font-medium">
                            {supplierFormData.category}
                            <X
                              className="w-3 h-3 cursor-pointer"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSupplierFormData({
                                  ...supplierFormData,
                                  category: "",
                                });
                              }}
                            />
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-sm">
                            Select or Type...
                          </span>
                        )}
                        <ChevronDown className="ml-auto w-4 h-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </CardContent>
                <div className="px-4 py-4 pb-0 border-t flex items-center justify-between bg-card">
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={handleSaveSupplier}
                      className="px-8"
                    >
                      {editingSupplierId ? "Update" : "Save"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={resetSupplierForm}
                    >
                      Cancel
                    </Button>
                  </div>
                  {validationError && (
                    <div className="flex items-center gap-2 text-red-600 bg-red-50 px-3 py-1.5 rounded-md border border-red-200 text-xs font-medium animate-in fade-in slide-in-from-right-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      {validationError}
                    </div>
                  )}
                </div>
              </Card>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Shared Category Selection Modal (High Z-Index) */}
      <AnimatePresence>
        {isCategorySelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-60 backdrop-blur-sm"
              onClick={() => setIsCategorySelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-100 max-w-[90vw] z-70 bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              {/* Header */}
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select Category</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsCategorySelectorOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>

              {/* Helper: Determine Current Active Categories */}
              {(() => {
                const activeCategories =
                  activeTab === "products"
                    ? distinctProductCategories
                    : activeTab === "materials"
                      ? distinctMaterialCategories
                      : distinctSupplierCategories;

                const filteredCategories = activeCategories.filter((c) =>
                  c.toLowerCase().includes(categorySearchTerm.toLowerCase()),
                );

                const currentSelectedCategory =
                  activeTab === "products"
                    ? productFormData.category
                    : activeTab === "materials"
                      ? materialFormData.category
                      : supplierFormData.category;

                const handleSelectCategory = (cat: string) => {
                  if (activeTab === "products") {
                    setProductFormData({ ...productFormData, category: cat });
                  } else if (activeTab === "materials") {
                    setMaterialFormData({ ...materialFormData, category: cat });
                  } else {
                    setSupplierFormData({ ...supplierFormData, category: cat });
                  }
                  setIsCategorySelectorOpen(false);
                  setCategorySearchTerm("");
                };

                return (
                  <>
                    {/* Search */}
                    <div className="p-3 border-b bg-muted/30">
                      <div className="relative">
                        <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                        <input
                          autoFocus
                          type="text"
                          placeholder="Search or create..."
                          value={categorySearchTerm}
                          onChange={(e) =>
                            setCategorySearchTerm(e.target.value)
                          }
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              if (categorySearchTerm.trim())
                                handleSelectCategory(categorySearchTerm);
                            }
                          }}
                          className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                        />
                      </div>
                    </div>

                    {/* List */}
                    <div className="overflow-y-auto flex-1 p-2 space-y-4">
                      {/* Create New Option */}
                      {categorySearchTerm &&
                        !activeCategories.some(
                          (c) =>
                            c.toLowerCase() ===
                            categorySearchTerm.toLowerCase(),
                        ) && (
                          <div>
                            <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                              Create New
                            </h4>
                            <div
                              className="flex items-center gap-2 px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                              onClick={() =>
                                handleSelectCategory(categorySearchTerm)
                              }
                            >
                              <div className="flex items-center justify-center w-4 h-4">
                                <Plus className="w-4 h-4 text-muted-foreground" />
                              </div>
                              <span>
                                Create "<strong>{categorySearchTerm}</strong>"
                              </span>
                            </div>
                          </div>
                        )}

                      {/* Existing Categories */}
                      <div>
                        <h4 className="px-2 text-xs font-semibold text-muted-foreground uppercase mb-1">
                          Existing Categories
                        </h4>
                        {filteredCategories.length === 0 ? (
                          <div className="px-2 text-sm text-muted-foreground italic">
                            {categorySearchTerm
                              ? "No matching categories found."
                              : "No categories yet."}
                          </div>
                        ) : (
                          filteredCategories.map((cat) => (
                            <div
                              key={cat}
                              className="flex items-center justify-between px-2 py-1.5 hover:bg-muted rounded-md cursor-pointer text-sm"
                              onClick={() => handleSelectCategory(cat)}
                            >
                              <div className="flex items-center gap-2">
                                <Tag className="w-4 h-4 text-muted-foreground" />
                                <span>{cat}</span>
                              </div>
                              {currentSelectedCategory === cat && (
                                <Check className="w-4 h-4 text-primary" />
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                );
              })()}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Supplier Selection Modal (High Z-Index) */}
      <AnimatePresence>
        {isSupplierSelectorOpen && (
          <>
            <motion.div
              variants={backdropVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed inset-0 bg-black/20 z-60 backdrop-blur-sm"
              onClick={() => setIsSupplierSelectorOpen(false)}
            />
            <motion.div
              variants={modalVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="fixed left-1/2 top-1/2 w-100 max-w-[90vw] z-70 bg-background border rounded-xl shadow-2xl flex flex-col max-h-125"
            >
              <div className="p-3 border-b flex items-center justify-between">
                <h3 className="font-semibold text-sm">Select Supplier</h3>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-6 w-6"
                  onClick={() => setIsSupplierSelectorOpen(false)}
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
              <div className="p-3 border-b bg-muted/30">
                <div className="relative">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <input
                    autoFocus
                    type="text"
                    placeholder="Search supplier..."
                    value={supplierSelectorSearchTerm}
                    onChange={(e) =>
                      setSupplierSelectorSearchTerm(e.target.value)
                    }
                    className="w-full pl-8 pr-4 py-2 text-sm bg-background border rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>
              </div>
              <div className="overflow-y-auto flex-1 p-2 space-y-2">
                {suppliers
                  .filter(
                    (s) =>
                      !s.archived &&
                      s.name
                        .toLowerCase()
                        .includes(supplierSelectorSearchTerm.toLowerCase()),
                  )
                  .map((supplier) => (
                    <div
                      key={supplier.id}
                      className="flex items-center justify-between px-3 py-2 hover:bg-muted rounded-md cursor-pointer text-sm group transition-colors"
                      onClick={() => {
                        setMaterialFormData({
                          ...materialFormData,
                          supplier: supplier.name,
                        });
                        setIsSupplierSelectorOpen(false);
                      }}
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">{supplier.name}</span>
                        <span className="text-xs text-muted-foreground">
                          {supplier.category} • {supplier.contact_person}
                        </span>
                      </div>
                      {materialFormData.supplier === supplier.name && (
                        <Check className="w-4 h-4 text-primary" />
                      )}
                    </div>
                  ))}
                {suppliers.filter(
                  (s) =>
                    !s.archived &&
                    s.name
                      .toLowerCase()
                      .includes(supplierSelectorSearchTerm.toLowerCase()),
                ).length === 0 && (
                  <div className="text-center text-sm text-muted-foreground py-4 italic">
                    No suppliers found.
                  </div>
                )}
              </div>
              {/* Added Register New Supplier Button */}
              <div className="p-2 border-t bg-muted/20">
                <Button
                  variant="ghost"
                  className="w-full justify-start gap-2 h-8 text-xs"
                  onClick={() => {
                    setIsSupplierSelectorOpen(false);
                    resetMaterialForm(); // Closes material form, clears data
                    setActiveTab("suppliers"); // Switch tab
                    // Ensure supplier form is fresh and open
                    setTimeout(() => {
                      resetSupplierForm();
                      setShowSupplierForm(true);
                    }, 100);
                  }}
                >
                  <Plus className="w-3 h-3" /> Register New Supplier
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Confirmation Dialog */}
      <AlertDialog
        open={alertConfig.isOpen}
        onOpenChange={(open) => {
          if (!open) setAlertConfig({ ...alertConfig, isOpen: false });
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {alertConfig.type === "delete"
                ? `Delete ${alertConfig.ids.length} Item(s)?`
                : alertConfig.type === "archive"
                  ? `Archive ${alertConfig.ids.length} Item(s)?`
                  : `Unarchive ${alertConfig.ids.length} Item(s)?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {alertConfig.type === "delete"
                ? "This action cannot be undone."
                : "This action will update the archive status."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmAction}
              className={
                alertConfig.type === "delete"
                  ? "bg-destructive text-white hover:bg-destructive/90"
                  : ""
              }
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </motion.div>
  );
}