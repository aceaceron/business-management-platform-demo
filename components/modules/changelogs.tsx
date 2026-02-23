"use client";

import React from "react";
import { motion } from "framer-motion";
import {
  GitCommit,
  Bug,
  Sparkles,
  Settings,
  FileText,
  BarChart3,
  Users,
  Package,
  Clock,
  Wallet,
  Receipt,
  Layout,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";

// --- Data Structure ---

type ChangeType = "feature" | "fix" | "update" | "planned" | "system";

interface ChangeItem {
  text: string;
  subItems?: string[];
  className?: string;
}

interface ChangeCategory {
  category: string;
  icon: any;
  items: ChangeItem[];
  type: ChangeType;
}

interface LogEntry {
  date: string;
  version?: string;
  changes: ChangeCategory[];
}

// --- Color Utility ---

const getModuleStyles = (category: string) => {
  const key = category.toLowerCase();

  if (key.includes("dashboard"))
    return {
      bg: "bg-blue-100 dark:bg-blue-900/30",
      text: "text-blue-700 dark:text-blue-400",
      border: "border-l-blue-500",
    };
  if (key.includes("invoice"))
    return {
      bg: "bg-emerald-100 dark:bg-emerald-900/30",
      text: "text-emerald-700 dark:text-emerald-400",
      border: "border-l-emerald-500",
    };
  if (key.includes("inventory"))
    return {
      bg: "bg-orange-100 dark:bg-orange-900/30",
      text: "text-orange-700 dark:text-orange-400",
      border: "border-l-orange-500",
    };
  if (key.includes("scheduling"))
    return {
      bg: "bg-violet-100 dark:bg-violet-900/30",
      text: "text-violet-700 dark:text-violet-400",
      border: "border-l-violet-500",
    };
  if (key.includes("roster"))
    return {
      bg: "bg-indigo-100 dark:bg-indigo-900/30",
      text: "text-indigo-700 dark:text-indigo-400",
      border: "border-l-indigo-500",
    };
  if (key.includes("payroll"))
    return {
      bg: "bg-pink-100 dark:bg-pink-900/30",
      text: "text-pink-700 dark:text-pink-400",
      border: "border-l-pink-500",
    };
  if (key.includes("expense"))
    return {
      bg: "bg-rose-100 dark:bg-rose-900/30",
      text: "text-rose-700 dark:text-rose-400",
      border: "border-l-rose-500",
    };
  if (key.includes("report"))
    return {
      bg: "bg-cyan-100 dark:bg-cyan-900/30",
      text: "text-cyan-700 dark:text-cyan-400",
      border: "border-l-cyan-500",
    };
  if (key.includes("client"))
    return {
      bg: "bg-teal-100 dark:bg-teal-900/30",
      text: "text-teal-700 dark:text-teal-400",
      border: "border-l-teal-500",
    };
  if (key.includes("bug"))
    return {
      bg: "bg-red-100 dark:bg-red-900/30",
      text: "text-red-700 dark:text-red-400",
      border: "border-l-red-500",
    };
  if (key.includes("system") || key.includes("sidebar"))
    return {
      bg: "bg-slate-100 dark:bg-slate-800",
      text: "text-slate-700 dark:text-slate-400",
      border: "border-l-slate-500",
    };

  // Default / New Features
  return {
    bg: "bg-primary/10",
    text: "text-primary",
    border: "border-l-primary",
  };
};

// --- Data ---

const CHANGELOG_DATA: LogEntry[] = [
  {
    date: "February 17",
    changes: [
      {
        category: "Reports",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Added Payroll in the expenses" },
          { text: "Replaced Average Hours/Day with Total Hours" },
          { text: "Modified and replaced widgets" },
          { text: "Added Sold Items Performance widget and to the PDF" },
          { text: "Redesigned Sold Items widget and Employee Attendance widget" },
        ],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Added Payroll in the expenses" },
          { text: "Updated contents and modified logic" },
          { text: "Replace Financial Performance to Sales Performance" },
        ],
      },
      {
        category: "Expenses",
        icon: Receipt,
        type: "update",
        items: [{ text: "Removed paid and overdue status in Expenses" }],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          {
            text: "Modified Sales Report table to include Receipt Title and Client columns",
          },
        ],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "update",
        items: [
          { text: "Modified Sidebar UI" },
          { text: "Moved the dark mode button in the settings modal" },
        ],
      },
      {
        category: "Payroll",
        icon: Wallet,
        type: "update",
        items: [{ text: "Added Payroll logic" }],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          { text: "Removed Attendance action buttons in the Attendance table" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [{ text: "Fixed false work hours acknowledged by Payroll" }],
      },
    ],
  },
  
  {
    date: "February 16",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [{ text: "Modified date format in Invoices table" }],
      },
      {
        category: "Expenses",
        icon: Receipt,
        type: "update",
        items: [
          { text: "Modified date format in Expenses table" },
          { text: "Added month selector in Expenses tables" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [{ text: "Added month selector in Planner table" }],
      },
      {
        category: "Payroll",
        icon: Wallet,
        type: "update",
        items: [
          { text: "Added Payroll History" },
          { text: "Modified payroll logic" }
        ],
      },
    ],
  },

  {
    date: "February 15",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "update",
        items: [{ text: "Added Contacts page" }],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [{ text: "Updated Summary Card style" }],
      },
      {
        category: "Reports",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Updated Summary Card style" },
          { text: "Updated date filter design" },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Updated Invoices animation" },
          { text: "Revert view invoices pages" },
          { text: "Updated Acknowledgement Receipt to Sales Report" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [{ text: "Updated Attendance report content" }],
      },
    ],
  },

  {
    date: "February 14",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Updated Sales Invoices UI" },
          { text: "Updated Delivery Receipt UI" },
          { text: "Updated Acknowledgement Receipt UI" },
          { text: "Updated Accounts Directory UI" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [{ text: "Updated Scheduling UI" }],
      },
      {
        category: "Expenses",
        icon: Receipt,
        type: "update",
        items: [
          { text: "Updated Expenses UI" },
          { text: "Added Bills and Purchase Order tab" },
        ],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [
          {
            text: "Modify Action Center widget to work but not functionable yet",
          },
        ],
      },
      {
        category: "Payroll",
        icon: Wallet,
        type: "update",
        items: [{ text: "Updated Payroll table design" }],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          {
            text: "Fixed unique receipt number not disappearing after the form was closed.",
          },
        ],
      },
    ],
  },
  {
    date: "February 13",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Renamed Sales Management to Sales Invoice" },
          { text: "Renamed Accounts to Account Directory" },
          {
            text: `Renamed from "Delivered to" to "Sold to" in Invoice receipt`,
          },
        ],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [{ text: "Replaced expenses widget to notes widget" }],
      },
      {
        category: "Attendance",
        icon: Clock,
        type: "update",
        items: [
          {
            text: "Added logic when adding another attendance is to autofill the form from the last entered data from the same employee",
          },
        ],
      },
      {
        category: "Reports",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Renamed Reports & Analytics to Analytics" },
          { text: "Added target project margin in summary card" },
          { text: "Refactored employee performance based on their attendance" },
          { text: "Redesigned Performance Report PDF" },
        ],
      },
      {
        category: "Payroll",
        icon: Wallet,
        type: "update",
        items: [
          { text: "Changed base salary from per hour to per day" },
          { text: "Modified form and added logic to autofill the date range" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          { text: "Renamed Events to Planner" },
          { text: "Renamed Events Management to Planner Management" },
        ],
      },
    ],
  },
  {
    date: "February 11",
    changes: [
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [{ text: "Updated Inventory table design" }],
      },
    ],
  },

  {
    date: "February 10",
    changes: [
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [{ text: "Removed total summary in Attendance PDF" }],
      },
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [
          { text: "Renamed amount to Cost per unit in Inventory table" },
          { text: "Added unit input type in the form" },
          { text: "Renamed Product Inventory to Inventory Management" },
          { text: "Redesigned inventory forms to be a pop up" },
          { text: "Redesigned UI to be compact" },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Modified sales invoice to include unit from the inventory" },
          {
            text: "Modified delivery receipt to include unit from the inventory",
          },
          { text: "Renamed heading to Sales Management" },
          { text: "Redesigned Invoice Form to be a pop up" },
          { text: "Redesigned DR Form to be a pop up" },
          { text: "Redesigned AR Form and Client Form to be a pop up" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          { text: "Renamed Scheduling to Events tab" },
          { text: "Redesigned scheduling forms to be a pop up" },
        ],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "update",
        items: [
          { text: "Modified sidebar to be collapsible" },
          { text: "Redesigned collapsible sidebar" },
        ],
      },
      {
        category: "System",
        icon: Settings,
        type: "update",
        items: [
          { text: "Moved header to sidebar" },
          { text: "Redesigned compact summary cards" },
        ],
      },
      {
        category: "Expenses",
        icon: Receipt,
        type: "update",
        items: [{ text: "Redesigned expenses form to be a pop up" }],
      },
    ],
  },

  {
    date: "February 9",
    changes: [
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [
          { text: "Added Value column in Materials table" },
          { text: "Fixed Material table divider" },
          { text: "Smaller summary cards" },
          {
            text: "Fixed sorting rule, when category is selected, it must be saved in the local storage",
          },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          { text: "Added work types and shift in the table" },
          { text: "Added Generate Attend Report feature" },
          { text: "Fixed Weekly Report attendance PDF" },
          {
            text: "Replace weekly or monthly report to custom date range in PDF",
          },
          { text: "Smaller summary cards" },
        ],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "update",
        items: [
          {
            text: "Renamed Invoices to Sales, and remove red dot alert feature",
          },
        ],
      },
      {
        category: "Sales",
        icon: ScrollText,
        type: "update",
        items: [{ text: "Smaller summary cards" }],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [{ text: "Smaller texts on Summary Card" }],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [{ text: "Redesigned Summary Card to be more compact" }],
      },
    ],
  },
  {
    date: "February 7",
    changes: [
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          {
            text: "Added Roster Type and Work Days in the employee form and database",
          },
          {
            text: "Added divider in the Roster table when sorting with Department",
          },
          { text: "Added working Attendance tab" },
          { text: "Refined Attendance tab features" },
        ],
      },
    ],
  },
  {
    date: "February 6",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "update",
        items: [{ text: "Redesigned loading design to be consistent" }],
      },
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [
          { text: "Added Materials and Suppliers tab" },
          {
            text: "Refined and finalized Materials and Suppliers tab features",
          },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          {
            text: "Fixed Accounts table not updating for total orders and total purchased",
          },
        ],
      },
    ],
  },
  {
    date: "February 5",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "update",
        items: [{ text: "Formatted code spacing and indentation" }],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Added style for the Account's category" },
          { text: "Added title in the DR table" },
          { text: "Added warning badge number per tab in Invoice module" },
          { text: "Replaced number badge with red icon" },
          { text: "Refactored DR form code" },
          { text: "Fixed Unarchive Selected Items" },
          { text: "Refactored Sales Invoice form code" },
          { text: "Fixed Sales Invoice tax computation in PDF" },
          { text: "Linked Sales Invoice data to Account data" },
          { text: "Finalized Invoice module" },
          { text: "Changed text align in the Sales Invoice PDF" },
          { text: "Changed text align in the DR PDF" },
        ],
      },
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [
          { text: "Commented out Low Stock Banner" },
          { text: "Sorting rule saved in the cookies" },
          { text: "Added Category filter" },
          { text: "Added multiple selections for Inventory table" },
          {
            text: "When category is selected as a sorting rule, a divider with header will display",
          },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [
          { text: "Merged the scheduling and roster module to one" },
          { text: "Added features to Scheduling module from Invoices module" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed outgoing status in DR not saving in the database" },
          { text: "Fixed address wrapping when selecting an Account" },
          { text: "Fixed Account status not saving" },
          { text: "Fixed AR table not showing badge icon" },
        ],
      },
    ],
  },
  {
    date: "February 4",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Finalized Acknowledgement Tab" },
          {
            text: "Finalized Acknowledgement PDF design, layout, and structure",
          },
          {
            text: "Implemented validation: 'Other' payment mode now requires a value",
          },
          { text: "Moved warning message beside form action buttons" },
          { text: "Fixed Title not being saved in the Delivery tab" },
          {
            text: "Added multiple selection option for the Sales Invoices table",
          },
          { text: "Redesigned generic action confirmation window" },
          {
            text: "Added multiple selection option for the Delivery Receipts (DR) table",
          },
          {
            text: "Removed sorting of selected invoices in Accounts Receivable (AR) tab",
          },
          { text: "Fixed static sorting icon in AR table" },
          { text: "Revised Sales Invoice PDF design and layout" },
          { text: "Added Title to Sales Invoice PDF" },
          { text: "Removed action buttons from invoice tables" },
          { text: "Revised Delivery Receipt (DR) PDF design and layout" },
          { text: "Added 'Outright' option in Business Type" },
          { text: "Revised Accounts Receivable (AR) PDF design and layout" },
          { text: "Fixed hardcoded tax calculation in PDFs" },
          {
            text: "Updated Account category options to: Retailer, Direct to Consumer",
          },
          { text: "Added Year filter to Acknowledgement tab" },
        ],
      },
    ],
  },

  {
    date: "February 3",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "feature",
        items: [
          { text: "Finalized Sales Invoice PDF generation" },
          { text: "Modified Sales Invoice filename format" },
          { text: "Added duplicate Sales Invoice feature" },
          {
            text: "Reformatted Delivery Receipts tab with functioning form and table",
          },
          { text: "Added unique invoice number generation with auto-populate" },
          { text: "Redesigned Delivery Receipt (DR) PDF" },
          { text: "Restructured code for better efficiency" },
          { text: "Added Year filter in Delivery Receipt tab" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [{ text: "Fixed Accounts data not saving correctly" }],
      },
    ],
  },
  {
    date: "February 2",
    changes: [
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          {
            text: "Renamed 'Invoice' to 'Sales Invoice' and 'Clients' to 'Accounts'",
          },
          {
            text: "Redesigned tabs: Added 'Delivery Receipts' and 'Acknowledgement Receipts'",
          },
          { text: "Added Line Items functionality when adding/editing" },
          {
            text: "Added form sections: 'Prepared by', 'Checked by', and 'Business Type'",
          },
          { text: "Added TIN input field in form and database" },
          {
            text: "Redesigned Invoice Preview (PDF generation pending revision)",
          },
          { text: "Implemented auto-selection for Prepared/Checked by fields" },
          { text: "Fixed logic when adding duplicated items" },
          { text: "Removed unnecessary conversion display features" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed delete button text color" },
          { text: "Resolved various Invoices module bugs" },
        ],
      },
    ],
  },
  {
    date: "February 1",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "update",
        items: [
          { text: "Added header for user settings (functionality pending)" },
          { text: "Optimized code structure for invoices.tsx" },
          { text: "Added tax-related inputs to system and database" },
          {
            text: "Added changelogs module for user-friendly latest system updates",
          },
        ],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "feature",
        items: [
          {
            text: "Added comparison summary from previous period in Summary Card",
          },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "feature",
        items: [
          {
            text: "Removed invoice date field when adding/editing (auto-generated)",
          },
          { text: "Added 'View Invoice' and 'Download PDF' features" },
          { text: "Added 'Print Invoice' feature" },
          {
            text: "Refactored invoices.tsx into multiple files for maintainability",
          },
          { text: "Implemented new design logic for summary cards" },
          { text: "Added currency conversion functionality" },
        ],
      },
      {
        category: "Clients",
        icon: Users,
        type: "update",
        items: [{ text: "Removed contact column for cleaner UI" }],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "update",
        items: [{ text: "Renamed 'Sales and Billings' back to 'Invoices'" }],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [{ text: "Fixed wrong currency sign when PHP is selected" }],
      },
      {
        category: "New Features Added by the Developer",
        icon: Sparkles,
        type: "feature",
        items: [
          {
            text: "THE FOLLOWING FEATURES ARE NOT DISPLAYED IN THE PROVIDED UI AND CAN BE REMOVED IF THE CLIENT REQUESTS.",
            className: "font-bold text-foreground",
          },
          {
            text: "Added Clients tab to store client data and track relationships",
          },
          { text: "Added real-time currency conversion in summary cards" },
          {
            text: "Added badge icons for immediate action visualization (e.g., Overdue)",
          },
          { text: "Added Sidebar badge counters for actionable items" },
        ],
      },
      {
        category: "Upcoming / Planned",
        icon: Clock,
        type: "planned",
        items: [
          { text: "Admin confirmation requirement for invoice deletion" },
        ],
      },
    ],
  },
  {
    date: "January 31",
    changes: [
      {
        category: "Inventory",
        icon: Package,
        type: "update",
        items: [
          { text: "Modified input on Category when adding/editing items" },
        ],
      },
      {
        category: "Dashboard",
        icon: BarChart3,
        type: "update",
        items: [{ text: "Redesigned Summary Card visual style" }],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed sortable header malfunction in Payroll table" },
          { text: "Fixed 'Today's Shift' window display in Dashboard" },
        ],
      },
    ],
  },
  {
    date: "January 30",
    changes: [
      {
        category: "Reports",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Modified summary card description for period comparison" },
          { text: "Added custom date range filtering" },
        ],
      },
      {
        category: "Expenses & Claims",
        icon: Receipt,
        type: "update",
        items: [{ text: "Modified form to display labels correctly" }],
      },
      {
        category: "Payroll",
        icon: Wallet,
        type: "update",
        items: [{ text: "Modified form to display labels correctly" }],
      },
      {
        category: "Roster",
        icon: Users,
        type: "feature",
        items: [
          { text: "Merged rosters and employees table logic" },
          { text: "Added Employee ID column and sortable headers" },
          {
            text: "Added badge icons for 'Ending Soon' and 'Inactive' employees",
          },
          { text: "Added header in add/edit forms" },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "feature",
        items: [
          { text: "Added Clients tab" },
          { text: "Modified Select Client input window" },
          { text: "Added header in add/edit forms" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "update",
        items: [{ text: "Modified multiple selection in Assignee input" }],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "update",
        items: [
          { text: "Renamed Invoices to 'Sales & Billing' (temporarily)" },
          { text: "Updated Payroll and Rosters icons" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed real-time updates for Invoices and Clients tables" },
          { text: "Fixed Sidebar badge counts for Employees and Payroll" },
          {
            text: "Fixed undefined values in Revenue Sources and Top Outstanding Invoice",
          },
          { text: "Fixed Roster form not clearing after submission" },
        ],
      },
    ],
  },
  {
    date: "January 29",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "feature",
        items: [{ text: "Implemented PWA (Progressive Web App) capabilities" }],
      },
      {
        category: "Sidebar",
        icon: Layout,
        type: "feature",
        items: [
          { text: "Added real-time badge icons for Overdue/Unpaid invoices" },
          { text: "Added badge icons for Low Stock items" },
          { text: "Added badge icons for Due/Overdue events" },
          { text: "Added badge icons for Pending Payroll" },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "update",
        items: [
          { text: "Fixed table overlay issues" },
          { text: "Added confirmation window for archive/delete actions" },
        ],
      },
      {
        category: "Inventory",
        icon: Package,
        type: "feature",
        items: [
          { text: "Added framer-motion animations" },
          { text: "Changed default currency to PHP" },
          {
            text: "Added sortable headers, floating messages, and confirmation windows",
          },
          { text: "Added low stock warning icons" },
          { text: "Added validation checks for Name and SKU" },
        ],
      },
      {
        category: "Scheduling",
        icon: Clock,
        type: "feature",
        items: [
          { text: "Added framer-motion animations" },
          { text: "Optimized input data types" },
          { text: "Added badge alerts for immediate events" },
        ],
      },
      {
        category: "Roster & Payroll",
        icon: Users,
        type: "feature",
        items: [
          { text: "Added Roster page for scheduling efficiency" },
          { text: "Added animations and standardized table features" },
          { text: "Added warning icons for pending payments" },
        ],
      },
      {
        category: "Expenses & Dashboard",
        icon: BarChart3,
        type: "update",
        items: [
          { text: "Standardized table features and animations" },
          { text: "Changed currency to PHP across modules" },
          { text: "Added Export PDF to Reports" },
        ],
      },
      {
        category: "Bugs Fixed",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed Dark Mode initial load toggle issue" },
          { text: "Fixed warning icon persisting on paid invoices" },
          { text: "Fixed input clearing issues in Scheduling" },
          { text: "Fixed unsorted dates in graphs" },
        ],
      },
    ],
  },
  {
    date: "January 28",
    changes: [
      {
        category: "System",
        icon: Settings,
        type: "system",
        items: [
          { text: "Frontend installed locally" },
          {
            text: "Supabase integration completed (Data dependency switched to DB)",
          },
          { text: "Added Dark Mode support" },
        ],
      },
      {
        category: "Invoices",
        icon: FileText,
        type: "feature",
        items: [
          { text: "Added Summary Icons and Tooltips" },
          { text: "Added Sort buttons and Warning icons for past due" },
          { text: "Automated 'Overdue' status updates" },
          { text: "Added validation checks" },
        ],
      },
      {
        category: "Bugs",
        icon: Bug,
        type: "fix",
        items: [
          { text: "Fixed input field clearing on cancel" },
          {
            text: "Identified bug: Initial load dark mode icon state mismatch",
          },
        ],
      },
    ],
  },
];

export function Changelogs() {
  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8 pb-20">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold tracking-tight">System Updates</h1>
        <p className="text-muted-foreground">
          Track the evolution of the Business Management Platform.
        </p>
      </div>

      <div className="relative border-l border-border ml-3 md:ml-6 space-y-12">
        {CHANGELOG_DATA.map((entry, index) => (
          <motion.div
            key={index}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="relative pl-8 md:pl-12"
          >
            {/* Timeline Dot */}
            <div className="absolute -left-1.25 md:-left-1.25 top-2 w-3 h-3 rounded-full bg-primary ring-4 ring-background" />

            <div className="flex flex-col gap-6">
              {/* Date Header */}
              <div className="flex items-baseline gap-3">
                <h2 className="text-xl font-semibold">{entry.date}</h2>
                <span className="text-xs font-medium text-muted-foreground bg-muted px-2 py-1 rounded-full">
                  2026
                </span>
              </div>

              {/* Grid of Changes */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {entry.changes.map((change, cIndex) => {
                  const styles = getModuleStyles(change.category);

                  return (
                    <div
                      key={cIndex}
                      className={cn(
                        "p-4 rounded-lg border bg-card text-card-foreground shadow-sm transition-all hover:shadow-md",
                        "border-l-4",
                        styles.border,
                      )}
                    >
                      <div className="flex items-center gap-2 mb-3">
                        <div
                          className={cn(
                            "p-2 rounded-md",
                            styles.bg,
                            styles.text,
                          )}
                        >
                          <change.icon className="w-4 h-4" />
                        </div>
                        <h3 className="font-medium">{change.category}</h3>

                        {/* Optional: Type Badge if needed */}
                        {change.type === "fix" && (
                          <span className="ml-auto text-[10px] uppercase font-bold text-red-500 bg-red-50 dark:bg-red-900/10 px-1.5 py-0.5 rounded">
                            FIX
                          </span>
                        )}
                      </div>

                      <ul className="space-y-2">
                        {change.items.map((item, iIndex) => (
                          <li
                            key={iIndex}
                            className="text-sm text-muted-foreground flex items-start gap-2"
                          >
                            <span className="mt-1.5 w-1 h-1 rounded-full bg-muted-foreground shrink-0" />
                            <span className={cn(item.className)}>
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
