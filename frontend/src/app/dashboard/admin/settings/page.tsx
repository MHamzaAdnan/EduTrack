// frontend/src/app/dashboard/admin/settings/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  FormControl,
  FormLabel,
  Switch,
  Input,
  Button,
  Stack,
  Textarea,
  useToast,
  Spinner,
} from "@chakra-ui/react";
import { Settings as SettingsIcon } from "lucide-react"; // Import Settings icon

// Make sure these paths are correct for your project
import DashboardSidebar from "@/components/ui/dashboard-sidebar";
import { DashboardHeader } from "@/components/ui/dashboard-header";

// Define an interface for your settings (good practice for type safety)
interface SystemSettings {
  allowRegistrations: boolean;
  contactEmail: string;
  systemMessage: string;
  defaultCurrency: string;
  // Add other settings here as your application grows
}

// Base URL for your API - **IMPORTANT: Replace with your actual backend API URL**
const API_BASE_URL = "http://localhost:3001/api"; // Example: If your backend runs on port 3001

export default function AdminSettingsPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true); // Loading state for initial fetch
  const [isSaving, setIsSaving] = useState(false); // State for save button

  // State for settings values, initialized with default/empty values
  const [settings, setSettings] = useState<SystemSettings>({
    allowRegistrations: true,
    contactEmail: "admin@edutrack.com",
    systemMessage:
      "Welcome to EduTrack! System will undergo maintenance on Sunday from 2 AM to 4 AM PKT.",
    defaultCurrency: "PKR",
  });

  // Function to fetch settings from the backend
  const fetchSettings = useCallback(async () => {
    setLoading(true);
    try {
      // You might need to send an authorization token with the request
      const response = await fetch(`${API_BASE_URL}/settings`, {
        headers: {
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`, // Example if using JWT
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: SystemSettings = await response.json();
      setSettings(data); // Update state with fetched settings
      toast({
        title: "Settings Loaded.",
        description: "System settings fetched successfully.",
        status: "info",
        duration: 2000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to fetch settings:", error);
      toast({
        title: "Error Loading Settings.",
        description:
          error.message || "Could not fetch system settings. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]); // `toast` is a stable reference from `useToast`, so it's safe to include.

  // User authentication, authorization, and initial settings fetch
  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    try {
      const userData = JSON.parse(currentUser);
      if (userData.role !== "admin") {
        toast({
          title: "Access Denied",
          description: "You do not have permission to access this page.",
          status: "error",
          duration: 3000,
          isClosable: true,
        });
        router.push("/auth/login");
        return;
      }
      setUser(userData);
      fetchSettings(); // Fetch settings only after successful authentication
    } catch (e) {
      console.error("Failed to parse user data from localStorage", e);
      router.push("/auth/login");
    }
  }, [router, toast, fetchSettings]); // Add fetchSettings to dependencies

  const handleSaveSettings = async () => {
    setIsSaving(true);
    try {
      const response = await fetch(`${API_BASE_URL}/settings`, {
        method: "PUT", // Use PUT or PATCH for updating resources
        headers: {
          "Content-Type": "application/json",
          // 'Authorization': `Bearer ${user.token}`, // If you have auth tokens
        },
        body: JSON.stringify(settings), // Send the entire settings object
      });

      if (!response.ok) {
        const errorData = await response.json(); // Attempt to read error message from API
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      // If your API returns the updated settings, you can re-set them
      // const updatedSettings: SystemSettings = await response.json();
      // setSettings(updatedSettings);

      toast({
        title: "Settings Saved.",
        description: "Your system settings have been updated.",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to save settings:", error);
      toast({
        title: "Failed to Save.",
        description:
          error.message || "Could not save system settings. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (!user || loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Spinner size="xl" color="blue.500" />
        <Text ml="4">Loading settings...</Text>
      </Flex>
    );
  }

  return (
    <Flex minH="100vh" bg="gray.50">
      <DashboardSidebar
        role="admin"
        isOpen={sidebarOpen}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
        onClose={() => setSidebarOpen(false)}
      />

      <Flex flex="1" direction="column" minW="0">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box as="main" flex="1" p="6">
          <Box mb="6">
            <Text fontSize="3xl" fontWeight="bold" color="gray.900" mb="2">
              System Settings
            </Text>
            <Text color="gray.600">
              Configure general application settings and preferences for EduTrack.
            </Text>
          </Box>

          <Box p="6" borderWidth="1px" borderRadius="lg" bg="white">
            <Stack spacing="6">
              <Text fontSize="xl" fontWeight="semibold" mb="4">
                General Settings
              </Text>

              <FormControl display="flex" alignItems="center">
                <FormLabel htmlFor="allow-registrations" mb="0" flex="1">
                  Allow New User Registrations
                  <Text fontSize="sm" color="gray.500">
                    Enable or disable new user sign-ups for the platform.
                  </Text>
                </FormLabel>
                <Switch
                  id="allow-registrations"
                  isChecked={settings.allowRegistrations}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      allowRegistrations: e.target.checked,
                    }))
                  }
                  colorScheme="teal"
                  size="lg"
                />
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="contact-email">
                  Admin Contact Email
                  <Text fontSize="sm" color="gray.500">
                    This email will be displayed for general inquiries.
                  </Text>
                </FormLabel>
                <Input
                  id="contact-email"
                  type="email"
                  value={settings.contactEmail}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      contactEmail: e.target.value,
                    }))
                  }
                  placeholder="Enter admin contact email"
                />
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="system-message">
                  Global System Message
                  <Text fontSize="sm" color="gray.500">
                    A message displayed prominently to all users (e.g., announcements,
                    maintenance warnings).
                  </Text>
                </FormLabel>
                <Textarea
                  id="system-message"
                  value={settings.systemMessage}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      systemMessage: e.target.value,
                    }))
                  }
                  placeholder="Enter a message to be displayed to all users..."
                  rows={4}
                />
              </FormControl>

              <FormControl>
                <FormLabel htmlFor="default-currency">
                  Default Currency for Financials
                  <Text fontSize="sm" color="gray.500">
                    Set the default currency used throughout the system for financial
                    transactions.
                  </Text>
                </FormLabel>
                <Input
                  id="default-currency"
                  value={settings.defaultCurrency}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      defaultCurrency: e.target.value.toUpperCase(),
                    }))
                  }
                  placeholder="e.g., PKR, USD, EUR"
                  maxLength={3}
                  textTransform="uppercase"
                />
              </FormControl>

              <Flex justify="flex-end">
                <Button
                  colorScheme="blue"
                  onClick={handleSaveSettings}
                  isLoading={isSaving}
                  loadingText="Saving..."
                  leftIcon={<SettingsIcon size={16} />}
                >
                  Save Changes
                </Button>
              </Flex>
            </Stack>
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}