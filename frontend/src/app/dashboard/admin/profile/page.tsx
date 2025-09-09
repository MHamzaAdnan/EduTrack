// frontend/src/app/dashboard/admin/profile/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  Avatar,
  Stack,
  FormControl,
  FormLabel,
  Input,
  Button,
  useToast,
  Spinner,
} from "@chakra-ui/react";
import { User, KeyRound, Save } from "lucide-react";

import DashboardSidebar from "@/components/ui/dashboard-sidebar";
import { DashboardHeader } from "@/components/ui/dashboard-header";

// Define an interface for the user/admin profile
interface AdminProfile {
  id: string; 
  name: string;
  email: string;
  role: string; 
  avatarUrl?: string; 
}

const API_BASE_URL = "http://localhost:3001/api";

export default function AdminProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<AdminProfile | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");

  const fetchAdminProfile = useCallback(async (userId: string) => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(`${API_BASE_URL}/admin/profile/${userId}`, {
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
            router.push("/auth/login");
            toast({
                title: "Unauthorized.",
                description: "Your session has expired or you lack permission. Please log in again.",
                status: "error",
                duration: 5000,
                isClosable: true,
                position: "top-right",
            });
            return;
        }
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: AdminProfile = await response.json();
      setName(data.name || "");
      setEmail(data.email || "");
      

      toast({
        title: "Profile Loaded.",
        description: "Your profile data has been fetched.",
        status: "info",
        duration: 2000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to fetch profile:", error);
      toast({
        title: "Error loading profile.",
        description: error.message || "Could not fetch profile data.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setLoading(false);
    }
  }, [router, toast]);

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
      fetchAdminProfile(userData.id);
    } catch (e) {
      console.error("Failed to parse user data from localStorage", e);
      router.push("/auth/login");
    }
  }, [router, toast, fetchAdminProfile]);

  // ... rest of your component remains the same ...
  const handleUpdateProfile = async () => {
    if (!user) return; 

    setIsSavingProfile(true);

    try {
      const token = localStorage.getItem("token"); // Get token
      const response = await fetch(`${API_BASE_URL}/admin/profile/${user.id}`, {
        method: "PUT", // Or PATCH for partial updates
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "", // Include authorization header
        },
        body: JSON.stringify({ name, email }), // Send updated name and email
      });

      if (!response.ok) {
        const errorData = await response.json(); // Attempt to read error message from API
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      const result: AdminProfile = await response.json(); // Assuming API returns updated profile
      
      const updatedUser = { 
          ...user, 
          name: result.name || name, 
          email: result.email || email,
      };
      localStorage.setItem("currentUser", JSON.stringify(updatedUser));
      setUser(updatedUser); // Update component state

      toast({
        title: "Profile Updated.",
        description: "Your profile information has been saved.",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error("Failed to update profile:", error);
      toast({
        title: "Update Failed.",
        description: error.message || "Could not update profile. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user) return; // Ensure user is loaded

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      toast({
        title: "Missing Fields.",
        description: "Please fill in all password fields.",
        status: "warning",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      return;
    }
    if (newPassword !== confirmNewPassword) {
      toast({
        title: "Password Mismatch.",
        description: "New password and confirm new password do not match.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      return;
    }
    if (newPassword.length < 8) { // Stronger password length validation
      toast({
        title: "Password Too Short.",
        description: "New password must be at least 8 characters long.",
        status: "warning",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      return;
    }

    setIsChangingPassword(true);

    try {
      const token = localStorage.getItem("token"); // Get token
      const response = await fetch(`${API_BASE_URL}/admin/change-password/${user.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "", // Include authorization header
        },
        body: JSON.stringify({ currentPassword, newPassword }), // Send required password fields
      });

      if (!response.ok) {
        const errorData = await response.json(); // Read error message from API
        throw new Error(errorData.message || `HTTP error! status: ${response.status}`);
      }

      toast({
        title: "Password Changed.",
        description: "Your password has been successfully updated.",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (error: any) {
      console.error("Failed to change password:", error);
      toast({
        title: "Password Change Failed.",
        description: error.message || "Could not change password. Please ensure current password is correct.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsChangingPassword(false);
    }
  };

  if (!user || loading) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Spinner size="xl" color="blue.500" />
        <Text ml="4">Loading profile...</Text>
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
              My Profile
            </Text>
            <Text color="gray.600">Manage your personal information and account settings.</Text>
          </Box>

          <Box p="6" borderWidth="1px" borderRadius="lg" bg="white">
            <Stack spacing="8">
              <Flex direction="column" align="center" mb="4">
                <Avatar
                  size="xl"
                  name={user.name}
                  src={user.avatarUrl || ""}
                  bg="blue.500"
                  color="white"
                  icon={<User />}
                />
                <Text fontSize="2xl" fontWeight="semibold" mt="2">
                  {user.name}
                </Text>
                <Text fontSize="md" color="gray.600">
                  {user.email}
                </Text>
                <Text fontSize="sm" color="gray.500" textTransform="capitalize">
                  Role: {user.role}
                </Text>
              </Flex>

              <Box>
                <Text fontSize="xl" fontWeight="semibold" mb="4">
                  Personal Information
                </Text>
                <FormControl mb="4">
                  <FormLabel htmlFor="name">Name</FormLabel>
                  <Input
                    id="name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </FormControl>
                <FormControl mb="4">
                  <FormLabel htmlFor="email">Email Address</FormLabel>
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </FormControl>
                <Flex justify="flex-end">
                  <Button
                    colorScheme="blue"
                    onClick={handleUpdateProfile}
                    isLoading={isSavingProfile}
                    loadingText="Updating..."
                    leftIcon={<Save size={16} />}
                  >
                    Update Profile
                  </Button>
                </Flex>
              </Box>

              <Box>
                <Text fontSize="xl" fontWeight="semibold" mb="4">
                  Change Password
                </Text>
                <FormControl mb="4">
                  <FormLabel htmlFor="current-password">
                    Current Password
                  </FormLabel>
                  <Input
                    id="current-password"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                  />
                </FormControl>
                <FormControl mb="4">
                  <FormLabel htmlFor="new-password">New Password</FormLabel>
                  <Input
                    id="new-password"
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                </FormControl>
                <FormControl mb="4">
                  <FormLabel htmlFor="confirm-new-password">
                    Confirm New Password
                  </FormLabel>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    value={confirmNewPassword}
                    onChange={(e) => setConfirmNewPassword(e.target.value)}
                  />
                </FormControl>
                <Flex justify="flex-end">
                  <Button
                    colorScheme="red"
                    onClick={handleChangePassword}
                    isLoading={isChangingPassword}
                    loadingText="Changing..."
                    leftIcon={<KeyRound size={16} />}
                  >
                    Change Password
                  </Button>
                </Flex>
              </Box>
            </Stack>
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}