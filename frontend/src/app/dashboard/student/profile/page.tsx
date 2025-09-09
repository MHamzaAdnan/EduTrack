// src/app/dashboard/student/profile/page.tsx
"use client";

import { useEffect, useState, ChangeEvent } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Input,
  Button,
  VStack,
  Spinner,
  Alert,
  AlertIcon,
  useToast,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { Edit, Save } from "lucide-react"; // Import icons for edit and save

// --- Custom Component Imports ---
import DashboardSidebar from "../../../../components/ui/dashboard-sidebar";
import { DashboardHeader } from "../../../../components/ui/dashboard-header";
// --- End Custom Component Imports ---

// UserType Interface (Centralize this if possible, e.g., in types/index.ts)
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  technology: string; // Student role uses 'technology'
  rollNumber?: string; // Optional for student profile
  dateOfBirth?: string; // Optional, e.g., "YYYY-MM-DD"
  address?: string; // Optional
  contactNumber?: string; // Optional
}

export default function StudentProfilePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState<Partial<UserType>>({
    name: "",
    email: "",
    technology: "",
    rollNumber: "",
    dateOfBirth: "",
    address: "",
    contactNumber: "",
  });

  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    const userData: UserType = JSON.parse(currentUser);
    if (userData.role !== "student") {
      router.push("/auth/login");
      return;
    }
    setUser(userData);
    setProfileData({
      name: userData.name,
      email: userData.email,
      technology: userData.technology,
      rollNumber: userData.rollNumber || "",
      dateOfBirth: userData.dateOfBirth || "",
      address: userData.address || "",
      contactNumber: userData.contactNumber || "",
    });

    // In a real app, you'd fetch the complete profile from DB
    const fetchUserProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        // ****** REAL WORLD SCENARIO: FETCH FROM YOUR API ******
        // const response = await fetch(`/api/student/profile?userId=${userData.id}`);
        // if (!response.ok) {
        //   throw new Error(`Error: ${response.status} ${response.statusText}`);
        // }
        // const data: UserType = await response.json();
        // setUser(data);
        // setProfileData({
        //   name: data.name,
        //   email: data.email,
        //   technology: data.technology,
        //   rollNumber: data.rollNumber || "",
        //   dateOfBirth: data.dateOfBirth || "",
        //   address: data.address || "",
        //   contactNumber: data.contactNumber || "",
        // });
        // *******************************************************

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay
        // Combine localStorage data with some mock extended data
        const mockExtendedData = {
            rollNumber: "STD-2023-001",
            dateOfBirth: "2000-01-15",
            address: "123 Main St, Anytown, USA",
            contactNumber: "0300-1234567",
        };
        const finalUserData = { ...userData, ...mockExtendedData };
        setUser(finalUserData);
        setProfileData({
            name: finalUserData.name,
            email: finalUserData.email,
            technology: finalUserData.technology,
            rollNumber: finalUserData.rollNumber || "",
            dateOfBirth: finalUserData.dateOfBirth || "",
            address: finalUserData.address || "",
            contactNumber: finalUserData.contactNumber || "",
        });
        // --- END MOCK DATA ---

      } catch (err: any) {
        setError(err.message || "Failed to load profile information.");
        console.error("Error fetching profile:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchUserProfile();
    }
  }, [router]);

  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { id, value } = e.target;
    setProfileData((prev) => ({ ...prev, [id]: value }));
  };

  const saveProfile = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // ****** REAL WORLD SCENARIO: SEND TO YOUR API ******
      // const response = await fetch(`/api/student/profile?userId=${user.id}`, {
      //   method: "PUT", // or PATCH
      //   headers: { "Content-Type": "application/json" },
      //   body: JSON.stringify(profileData),
      // });
      // if (!response.ok) {
      //   throw new Error(`Error: ${response.status} ${response.statusText}`);
      // }
      // const updatedUser: UserType = await response.json();
      // ***************************************************

      // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
      await new Promise((resolve) => setTimeout(resolve, 500)); // Simulate network delay
      const updatedUser = { ...user, ...profileData }; // Update local state for mock
      // --- END MOCK DATA ---

      localStorage.setItem("currentUser", JSON.stringify(updatedUser)); // Update localStorage
      setUser(updatedUser); // Update component's user state
      setEditingProfile(false);
      toast({
        title: "Profile updated.",
        description: "Your profile information has been saved.",
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
    } catch (err: any) {
      setError(err.message || "Failed to save profile information.");
      toast({
        title: "Error saving profile.",
        description: err.message || "Please try again.",
        status: "error",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      console.error("Error saving profile:", err);
    } finally {
      setLoading(false);
    }
  };

  if (!user || loading) {
    return (
      <Flex justify="center" align="center" minH="100vh" bg="gray.50">
        <Spinner size="xl" color="blue.500" />
      </Flex>
    );
  }

  if (error) {
    return (
      <Flex justify="center" align="center" minH="100vh" bg="gray.50">
        <Alert status="error" width="auto">
          <AlertIcon />
          {error}
        </Alert>
      </Flex>
    );
  }

  return (
    <Flex height="100vh" overflow="hidden">
      <DashboardSidebar
        role="student"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          userSpecialization={user.technology}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            My Profile
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Manage your personal and academic details.
          </Text>

          <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
            <Flex justify="flex-end" mb="4">
              {editingProfile ? (
                <Button
                  variant="solid"
                  colorScheme="blue"
                  size="sm"
                  onClick={saveProfile}
                  leftIcon={<Save size={16} />}
                  isLoading={loading} // Show loading spinner on button
                  loadingText="Saving"
                >
                  Save Changes
                </Button>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditingProfile(!editingProfile)}
                  leftIcon={<Edit size={16} />}
                >
                  Edit Profile
                </Button>
              )}
            </Flex>

            {editingProfile ? (
              <SimpleGrid columns={{ base: 1, md: 2 }} spacing="4">
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Full Name</Text>
                  <Input
                    id="name"
                    value={profileData.name}
                    onChange={handleInputChange}
                  />
                </Box>
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Email</Text>
                  <Input
                    id="email"
                    type="email"
                    value={profileData.email}
                    onChange={handleInputChange}
                    isDisabled={true} // Email is usually not editable
                  />
                </Box>
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Roll Number</Text>
                  <Input
                    id="rollNumber"
                    value={profileData.rollNumber}
                    onChange={handleInputChange}
                  />
                </Box>
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Technology / Program</Text>
                  <Input
                    id="technology"
                    value={profileData.technology}
                    onChange={handleInputChange}
                  />
                </Box>
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Date of Birth</Text>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={profileData.dateOfBirth}
                    onChange={handleInputChange}
                  />
                </Box>
                <Box>
                  <Text mb="1" fontSize="sm" fontWeight="medium">Contact Number</Text>
                  <Input
                    id="contactNumber"
                    type="tel"
                    value={profileData.contactNumber}
                    onChange={handleInputChange}
                  />
                </Box>
                <Box gridColumn={{ base: "span 1", md: "span 2" }}> {/* Full width on mobile, spans 2 columns on desktop */}
                  <Text mb="1" fontSize="sm" fontWeight="medium">Address</Text>
                  <Input
                    id="address"
                    value={profileData.address}
                    onChange={handleInputChange}
                  />
                </Box>
              </SimpleGrid>
            ) : (
              <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing="6">
                <Box p="4" bg="blue.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="blue.900">Full Name</Text>
                  <Text fontSize="md" color="blue.600">{user.name}</Text>
                </Box>
                <Box p="4" bg="green.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="green.900">Email</Text>
                  <Text fontSize="md" color="green.600">{user.email}</Text>
                </Box>
                <Box p="4" bg="purple.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="purple.900">Technology / Program</Text>
                  <Text fontSize="md" color="purple.600">{user.technology}</Text>
                </Box>
                <Box p="4" bg="teal.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="teal.900">Roll Number</Text>
                  <Text fontSize="md" color="teal.600">{user.rollNumber || "N/A"}</Text>
                </Box>
                <Box p="4" bg="pink.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="pink.900">Date of Birth</Text>
                  <Text fontSize="md" color="pink.600">{user.dateOfBirth || "N/A"}</Text>
                </Box>
                <Box p="4" bg="cyan.50" borderRadius="lg" textAlign="center">
                  <Text fontSize="lg" fontWeight="semibold" color="cyan.900">Contact Number</Text>
                  <Text fontSize="md" color="cyan.600">{user.contactNumber || "N/A"}</Text>
                </Box>
                <Box p="4" bg="orange.50" borderRadius="lg" textAlign="center" gridColumn={{ base: "span 1", md: "span 2", lg: "span 3" }}> {/* Spans full width on larger screens */}
                  <Text fontSize="lg" fontWeight="semibold" color="orange.900">Address</Text>
                  <Text fontSize="md" color="orange.600">{user.address || "N/A"}</Text>
                </Box>
              </SimpleGrid>
            )}
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}