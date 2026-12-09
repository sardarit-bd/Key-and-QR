import {
  Home,
  Quote,
  Sparkles,
  QrCode,
  Heart,
  Gift,
  BookOpen,
  CreditCard,
  Settings,
  Users,
  LayoutDashboard,
  Tag,
  ShoppingBag,
  PenLine,
  Package,
  User,
  UserCircle,
  BarChart3,
  MessageSquare,
  CreditCardIcon,
  DollarSign,
  Layers,
  ImageIcon,
  Megaphone,
  Music,
  Widget,
  Clock,
  CheckCircle,
  XCircle,
  Link2,
  FileText,
} from "@/components/icons/dashboardIcons";

/**
 * Subscription Plans
 */
export const SUBSCRIPTION_PLANS = {
  FREE: "free",
  PREMIUM: "premium",
  TRIAL: "trial",
  EXPIRED: "expired",
  ADMIN: "admin",
};

/**
 * Menu Visibility Rules
 */
export const MENU_VISIBILITY = {
  ALL: "all",
  FREE: "free",
  PREMIUM: "premium",
  ADMIN: "admin",
  AUTHENTICATED: "authenticated",
};

/**
 * Sidebar Configuration
 * Centralized menu configuration
 *
 * 8 sidebar items for user dashboard:
 * 1. Overview
 * 2. Scan History
 * 3. My Quotes
 * 4. Submit Quote
 * 5. Favorites
 * 6. Orders
 * 7. Subscription
 * 8. Profile
 */
export const SIDEBAR_CONFIG = {
  // Menu items configuration
  menuItems: [
    {
      id: "overview",
      title: "Overview",
      icon: LayoutDashboard,
      href: "/dashboard/user",
      exact: true,
      visibility: MENU_VISIBILITY.ALL,
    },
    // {
    //   id: "my-qr",
    //   title: "My QR",
    //   icon: QrCode,
    //   href: "/dashboard/user/my-qr",
    //   visibility: MENU_VISIBILITY.ALL,
    // },
    {
      id: "scan-history",
      title: "Latest Quotes",
      icon: Quote,
      href: "/dashboard/user/scan-history",
      visibility: MENU_VISIBILITY.ALL,
    },
    {
      id: "favorites",
      title: "Collection",
      icon: Heart,
      href: "/dashboard/user/favorites",
      visibility: MENU_VISIBILITY.ALL,
    },
    {
      id: "submit-quote",
      title: "Submit Quote",
      icon: PenLine,
      visibility: MENU_VISIBILITY.ALL,
      children: [
        {
          id: "submit-quote-submit",
          title: "Submit",
          icon: PenLine,
          href: "/dashboard/user/submit-quote",
          visibility: MENU_VISIBILITY.ALL,
        },
        {
          id: "submission-history",
          title: "Submission History",
          icon: Clock,
          href: "/dashboard/user/submit-quote/history",
          visibility: MENU_VISIBILITY.ALL,
        },
      ],
    },
    {
      id: "orders",
      title: "Orders",
      icon: Package,
      href: "/dashboard/user/orders",
      visibility: MENU_VISIBILITY.ALL,
    },
    {
      id: "subscription",
      title: "Subscription",
      icon: CreditCard,
      href: "/dashboard/user/premium",
      visibility: MENU_VISIBILITY.ALL,
    },
    {
      id: "profile",
      title: "Profile",
      icon: UserCircle,
      href: "/dashboard/user/profile",
      visibility: MENU_VISIBILITY.ALL,
    },
  ],

  // Admin menu items (separate section)
  adminMenuItems: [
    {
      id: "admin-dashboard",
      title: "Overview",
      icon: LayoutDashboard,
      href: "/dashboard/admin",
      exact: true,
      visibility: MENU_VISIBILITY.ADMIN,
    },
    {
      id: "admin-users",
      title: "Users",
      icon: Users,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-users-all",
          title: "All Users",
          icon: Users,
          href: "/dashboard/admin/users",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-users-active",
          title: "Active Users",
          icon: CheckCircle,
          href: "/dashboard/admin/users?status=active",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-users-suspended",
          title: "Suspended Users",
          icon: XCircle,
          href: "/dashboard/admin/users?status=suspended",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-users-admins",
          title: "Administrators",
          icon: UserCircle,
          href: "/dashboard/admin/users?role=admin",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-users-moderators",
          title: "Moderators",
          icon: User,
          href: "/dashboard/admin/users?role=moderator",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-products",
      title: "Products",
      icon: ShoppingBag,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-products-all",
          title: "All Products",
          icon: ShoppingBag,
          href: "/dashboard/admin/products",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-product-categories",
          title: "Product Categories",
          icon: Layers,
          href: "/dashboard/admin/product-categories",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-orders",
      title: "Orders",
      icon: Package,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-orders-all",
          title: "All Orders",
          icon: Package,
          href: "/dashboard/admin/orders",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-orders-pending-qr",
          title: "Pending Orders",
          icon: Clock,
          href: "/dashboard/admin/orders?tagAssignment=pending_assignment",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-orders-completed",
          title: "Completed Orders",
          icon: CheckCircle,
          href: "/dashboard/admin/orders?fulfillment=delivered",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-tags",
      title: "QR Tags",
      icon: QrCode,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-tags-all",
          title: "All Tags",
          icon: Tag,
          href: "/dashboard/admin/tags",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-tags-assign",
          title: "QR Tag Assign",
          icon: Link2,
          href: "/dashboard/admin/assignment",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-tags-assigned",
          title: "QR Tag Assigned",
          icon: CheckCircle,
          href: "/dashboard/admin/tags/assigned",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-quotes",
      title: "Quotes",
      icon: Quote,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-quotes-all",
          title: "All Quotes",
          icon: FileText,
          href: "/dashboard/admin/quotes",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-visual-quotes",
          title: "Create Quotes",
          icon: PenLine,
          href: "/dashboard/admin/quotes/create-visual",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-quotes-pending",
          title: "Pending Quotes",
          icon: Clock,
          href: "/dashboard/admin/quotes/pending?status=pending",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-quotes-approved",
          title: "Approved Quotes",
          icon: CheckCircle,
          href: "/dashboard/admin/quotes/pending?status=approved",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-quotes-rejected",
          title: "Rejected Quotes",
          icon: XCircle,
          href: "/dashboard/admin/quotes/pending?status=rejected",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-gift-messages",
      title: "Gift Messages",
      icon: Gift,
      href: "/dashboard/admin/gift-messages",
      visibility: MENU_VISIBILITY.ADMIN,
    },
    {
      id: "admin-music",
      title: "Music Library",
      icon: Music,
      href: "/dashboard/admin/music",
      visibility: MENU_VISIBILITY.ADMIN,
    },
    {
      id: "admin-categories",
      title: "Categories",
      icon: Widget,
      href: "/dashboard/admin/categories",
      visibility: MENU_VISIBILITY.ADMIN,
    },
    {
      id: "admin-subscriptions",
      title: "Subscriptions",
      icon: CreditCard,
      href: "/dashboard/admin/subscriptions",
      visibility: MENU_VISIBILITY.ADMIN,
    },
    {
      id: "admin-content",
      title: "Content Management",
      icon: ImageIcon,
      visibility: MENU_VISIBILITY.ADMIN,
      children: [
        {
          id: "admin-content-homepage-hero",
          title: "Homepage Hero",
          icon: Home,
          href: "/dashboard/admin/content/homepage-hero",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-content-shop-hero",
          title: "Shop Hero",
          icon: ShoppingBag,
          href: "/dashboard/admin/content/shop-hero",
          visibility: MENU_VISIBILITY.ADMIN,
        },
        {
          id: "admin-content-announcement",
          title: "Announcement Banner",
          icon: Megaphone,
          href: "/dashboard/admin/content/announcement",
          visibility: MENU_VISIBILITY.ADMIN,
        },
      ],
    },
    {
      id: "admin-profile",
      title: "Profile",
      icon: UserCircle,
      href: "/dashboard/admin/profile",
      visibility: MENU_VISIBILITY.ADMIN,
    },
  ],

  // Upgrade card configuration
  upgradeCard: {
    free: {
      title: "Unlock Unlimited Inspiration",
      description: "Get unlimited quotes and all categories.",
      ctaText: "Upgrade Now",
      ctaHref: "/dashboard/user/premium",
      show: true,
    },
    trial: {
      title: "Your Trial is Active!",
      description: "Enjoy all premium features. Upgrade anytime.",
      ctaText: "Upgrade Now",
      ctaHref: "/dashboard/user/premium",
      show: true,
    },
    expired: {
      title: "Subscription Expired",
      description:
        "Renew your subscription to continue enjoying premium features.",
      ctaText: "Renew Now",
      ctaHref: "/dashboard/user/premium",
      show: true,
    },
    premium: {
      title: "You're a Premium Member!",
      description: "Thank you for supporting us.",
      ctaText: "Manage Subscription",
      ctaHref: "/dashboard/user/premium",
      show: false,
    },
    admin: {
      title: "Admin Panel",
      description: "Manage your platform.",
      ctaText: "Go to Admin",
      ctaHref: "/admin/dashboard",
      show: false,
    },
  },

  // Profile configuration
  profile: {
    showMemberSince: true,
    showSubscription: true,
  },
};

/**
 * Menu icons mapping (for dynamic imports)
 */
export const ICON_MAP = {
  Home,
  Quote,
  Sparkles,
  QrCode,
  Heart,
  Gift,
  BookOpen,
  CreditCard,
  Settings,
  Users,
  LayoutDashboard,
  Tag,
  ShoppingBag,
  PenLine,
  Package,
  User,
  UserCircle,
  BarChart3,
  MessageSquare,
  CreditCardIcon,
  DollarSign,
  Layers,
  ImageIcon,
  Music,
};

export default SIDEBAR_CONFIG;
