// src/app/dashboard/student/fees/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  Progress,
  Spinner,
  Alert,
  AlertIcon,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";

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
}

// Fees Data Interface
interface FeesData {
  total: number;
  paid: number;
  due: number;
}

export default function StudentFeesPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [feesInfo, setFeesInfo] = useState<FeesData | null>(null);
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
    if (userData.role !== "student") {
      router.push("/auth/login");
      return;
    }
    setUser(userData);

    const fetchFeesData = async () => {
      try {
        setLoading(true);
        setError(null); // Clear previous errors

        // ****** REAL WORLD SCENARIO: FETCH FROM YOUR API ******
        // const response = await fetch(`/api/student/fees?userId=${userData.id}`);
        // if (!response.ok) {
        //   throw new Error(`Error: ${response.status} ${response.statusText}`);
        // }
        // const data: FeesData = await response.json();
        // setFeesInfo(data);
        // *******************************************************

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay
        const mockFees: { [key: string]: FeesData } = {
          "Computer Science": { total: 50000, paid: 35000, due: 15000 },
          "Information Technology": { total: 45000, paid: 30000, due: 15000 },
          "Software Engineering": { total: 55000, paid: 40000, due: 15000 },
          "Data Science": { total: 60000, paid: 45000, due: 15000 },
          "Cybersecurity": { total: 52000, paid: 37000, due: 15000 },
          "Web Development": { total: 40000, paid: 25000, due: 15000 },
        };
        // Use user's technology to get relevant mock fees
        setFeesInfo(mockFees[userData.technology] || { total: 0, paid: 0, due: 0 });
        // --- END MOCK DATA ---

      } catch (err: any) {
        setError(err.message || "Failed to load fees information.");
        console.error("Error fetching fees:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) { // Only fetch if user data is available
        fetchFeesData();
    }
  }, [router]);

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

  const paymentProgress = feesInfo && feesInfo.total > 0 ? (feesInfo.paid / feesInfo.total) * 100 : 0;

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
            Fees Information
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Your current fee status for {user.technology}.
          </Text>

          {feesInfo ? (
            <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
              <SimpleGrid columns={{ base: 1, md: 3 }} spacing="6" mb="6">
                <Box p="4" bg="blue.50" borderRadius="lg" textAlign="center">
                  <Stat>
                    <StatLabel fontSize="lg" fontWeight="semibold" color="blue.900">Total Fees</StatLabel>
                    <StatNumber fontSize="2xl" fontWeight="bold" color="blue.600">PKR {feesInfo.total.toLocaleString()}</StatNumber>
                  </Stat>
                </Box>
                <Box p="4" bg="green.50" borderRadius="lg" textAlign="center">
                  <Stat>
                    <StatLabel fontSize="lg" fontWeight="semibold" color="green.900">Paid Amount</StatLabel>
                    <StatNumber fontSize="2xl" fontWeight="bold" color="green.600">PKR {feesInfo.paid.toLocaleString()}</StatNumber>
                  </Stat>
                </Box>
                <Box p="4" bg="orange.50" borderRadius="lg" textAlign="center">
                  <Stat>
                    <StatLabel fontSize="lg" fontWeight="semibold" color="orange.900">Due Amount</StatLabel>
                    <StatNumber fontSize="2xl" fontWeight="bold" color="orange.600">PKR {feesInfo.due.toLocaleString()}</StatNumber>
                  </Stat>
                </Box>
              </SimpleGrid>

              <Box mt="6">
                <Flex justify="space-between" fontSize="sm" mb="2">
                  <Text fontWeight="medium">Payment Progress</Text>
                  <Text fontWeight="medium">{paymentProgress.toFixed(1)}%</Text>
                </Flex>
                <Progress value={paymentProgress} size="md" colorScheme="orange" borderRadius="md" />
                {feesInfo.due > 0 && (
                    <Text fontSize="sm" color="red.500" mt="2">
                        Please clear your remaining dues of PKR {feesInfo.due.toLocaleString()}.
                    </Text>
                )}
                 {feesInfo.due === 0 && (
                    <Text fontSize="sm" color="green.500" mt="2">
                        All fees have been paid.
                    </Text>
                )}
              </Box>
            </Box>
          ) : (
            <Text fontSize="md" color="gray.500">No fees information available.</Text>
          )}
        </Box>
      </Flex>
    </Flex>
  );
}