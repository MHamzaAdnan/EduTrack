// src/app/dashboard/teacher/profile/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  VStack,
  Spinner,
  Alert,
  AlertIcon,
  Avatar,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  // StatHelpText, // Not used, removed for clarity
  Divider,
  // Button, // Removed as editing is dropped
  // useDisclosure, // Removed as editing is dropped
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { User, Mail, Phone, MapPin, Briefcase, Award } from "lucide-react"; // Edit icon also removed

// --- Custom Component Imports ---
import DashboardSidebar from "../../../../components/ui/dashboard-sidebar";
import { DashboardHeader } from "../../../../components/ui/dashboard-header";
// Removed import for EditProfileModal
// --- End Custom Component Imports ---

// UserType Interface (Centralize this if possible, e.g., in types/index.ts)
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  faculty?: string;
  experience?: string;
  qualifications?: string[];
  phone?: string;
  address?: string;
  imageUrl?: string;
}

export default function TeacherProfilePage() {
  const router = useRouter();
  // Removed useDisclosure state for modal
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    const userData: UserType = JSON.parse(currentUser);
    if (userData.role !== "teacher") {
      router.push("/auth/login");
      return;
    }
    setUser(userData);

    const fetchTeacherProfile = async () => {
      try {
        setLoading(true);
        setError(null);

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay

        // Extend existing user data with more profile specific details
        const mockProfileData: Partial<UserType> = {
          id: userData.id,
          name: userData.name || "Dr. Aisha Kamal",
          email: userData.email || "aisha.kamal@educonnect.com",
          role: "teacher",
          faculty: "Computer Science",
          experience: "12 years",
          qualifications: ["PhD (AI)", "MSc (CS)", "BSc (Software Eng.)"],
          phone: "+92 3XX XXXXXXX",
          address: "Block 10, Gulshan-e-Iqbal, Karachi",
          imageUrl: "https://via.placeholder.com/150/800080/FFFFFF?text=AK",
        };
        setUser((prevUser) => ({ ...prevUser, ...(mockProfileData as UserType) }));
        // --- END MOCK DATA ---
      } catch (err: any) {
        setError(err.message || "Failed to load profile data.");
        console.error("Error fetching teacher profile:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchTeacherProfile();
    }
  }, [router]);

  // Removed handleProfileSave function as editing is dropped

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
        role="teacher"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          userSpecialization={user.faculty}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          {/* Removed Flex with Button for Edit */}
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            My Profile
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            View your personal and professional information.
          </Text>

          <VStack spacing="6" align="stretch">
            <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex align="center" mb="6" direction={{ base: "column", md: "row" }} textAlign={{ base: "center", md: "left" }}>
                <Avatar size="xl" name={user.name} src={user.imageUrl} mb={{ base: 4, md: 0 }} mr={{ base: 0, md: 6 }} />
                <Box>
                  <Heading as="h2" size="lg" color="blue.700">{user.name}</Heading>
                  <Text fontSize="md" color="gray.600">
                    <Flex align="center" justify={{ base: "center", md: "flex-start" }}>
                      <Box mr="8px">
                        <User size={16} />
                      </Box>
                      {user.role.charAt(0).toUpperCase() + user.role.slice(1)}
                      {user.faculty && ` | ${user.faculty}`}
                    </Flex>
                  </Text>
                </Box>
              </Flex>

              <Divider my="4" />

              <SimpleGrid columns={{ base: 1, md: 2 }} spacing="6">
                <Stat>
                  <StatLabel>
                    <Flex align="center">
                      <Box mr="8px">
                        <Mail size={16} />
                      </Box>{" "}
                      Email
                    </Flex>
                  </StatLabel>
                  <StatNumber fontSize="lg">{user.email}</StatNumber>
                </Stat>
                {user.phone && (
                  <Stat>
                    <StatLabel>
                      <Flex align="center">
                        <Box mr="8px">
                          <Phone size={16} />
                        </Box>{" "}
                        Phone
                      </Flex>
                    </StatLabel>
                    <StatNumber fontSize="lg">{user.phone}</StatNumber>
                  </Stat>
                )}
                {user.address && (
                  <Stat>
                    <StatLabel>
                      <Flex align="center">
                        <Box mr="8px">
                          <MapPin size={16} />
                        </Box>{" "}
                        Address
                      </Flex>
                    </StatLabel>
                    <StatNumber fontSize="lg">{user.address}</StatNumber>
                  </Stat>
                )}
                {user.experience && (
                  <Stat>
                    <StatLabel>
                      <Flex align="center">
                        <Box mr="8px">
                          <Briefcase size={16} />
                        </Box>{" "}
                        Experience
                      </Flex>
                    </StatLabel>
                    <StatNumber fontSize="lg">{user.experience}</StatNumber>
                  </Stat>
                )}
              </SimpleGrid>

              {user.qualifications && user.qualifications.length > 0 && (
                <>
                  {" "}
                  {/* Added Fragment to wrap multiple JSX elements */}
                  <Divider my="6" />
                  <Box>
                    <Stat>
                      <StatLabel mb="2">
                        <Flex align="center">
                          <Box mr="8px">
                            <Award size={16} />
                          </Box>{" "}
                          Qualifications
                        </Flex>
                      </StatLabel>
                      <VStack align="flex-start" spacing="1">
                        {user.qualifications.map((qualification, index) => (
                          <Text key={index} fontSize="lg" color="gray.700">
                            - {qualification}
                          </Text>
                        ))}
                      </VStack>
                    </Stat>
                  </Box>
                </>
              )}
            </Box>
          </VStack>
        </Box>
      </Flex>

    </Flex>
  );
}