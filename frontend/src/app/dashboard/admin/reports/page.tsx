// frontend/src/app/dashboard/admin/reports/page.tsx
"use client";

import { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Icon,
  Button,
  Spinner, // Import Spinner for loading state
  useToast, // Import useToast for notifications
} from "@chakra-ui/react";
import {
  Users,
  MessageSquare,
  ClipboardCheck,
  Download,
  BookOpen, // Added for potential course/enrollment reports
  DollarSign, // Added for financial reports
} from "lucide-react";

import DashboardSidebar from "@/components/ui/dashboard-sidebar";
import { DashboardHeader } from "@/components/ui/dashboard-header";

// Define an interface for your report statistics (good practice for type safety)
interface ReportStats {
  totalUsers: number;
  activeStudents: number;
  registeredTeachers: number;
  completedComplaints: number;
  // Add other stats as needed
}

// Base URL for your API - **IMPORTANT: Replace with your actual backend API URL**
const API_BASE_URL = "http://localhost:3001/api"; // Example: If your backend runs on port 3001

export default function AdminReportsPage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [reportStats, setReportStats] = useState<ReportStats | null>(null); // State for actual report stats
  const [loadingStats, setLoadingStats] = useState(true); // Loading state for key metrics
  const [isGeneratingReport, setIsGeneratingReport] = useState<string | null>(null); // State to track which report is being generated

  // Function to fetch report statistics from the backend
  const fetchReportStats = useCallback(async () => {
    setLoadingStats(true);
    try {
      // You might need to send an authorization token with the request
      const response = await fetch(`${API_BASE_URL}/reports/stats`, {
        headers: {
          // 'Authorization': `Bearer ${localStorage.getItem('token')}`, // Example if using JWT
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data: ReportStats = await response.json();
      setReportStats(data);
    } catch (error: any) {
      console.error("Failed to fetch report statistics:", error);
      toast({
        title: "Error Loading Stats.",
        description:
          error.message || "Could not fetch key report statistics.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setLoadingStats(false);
    }
  }, [toast]);

  // Handle report generation (e.g., PDF, CSV, Excel)
  const handleGenerateReport = async (reportType: string, format: string) => {
    setIsGeneratingReport(reportType); // Set loading state for the specific report
    toast({
      title: `Generating ${reportType} Report...`,
      description: `Please wait while the ${format.toUpperCase()} report is prepared.`,
      status: "info",
      duration: 3000,
      isClosable: true,
      position: "top",
    });

    try {
      // Example API call for generating a report
      const response = await fetch(
        `${API_BASE_URL}/reports/generate/${reportType}?format=${format}`,
        {
          method: "GET", // Or POST if parameters are complex or sensitive
          headers: {
            // 'Authorization': `Bearer ${user.token}`, // If you have auth tokens
            "Content-Type": "application/json", // Important if sending a body
          },
          // body: JSON.stringify({ /* optional payload, e.g., date range */ })
        }
      );

      if (!response.ok) {
        // Attempt to read error message from API
        const errorText = await response.text();
        throw new Error(errorText || `HTTP error! status: ${response.status}`);
      }

      // Assuming the backend returns a file directly
      const blob = await response.blob();
      const filename = response.headers.get("Content-Disposition")?.split("filename=")[1] || `${reportType}_report.${format}`;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename.replace(/"/g, ''); // Remove quotes if present
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      toast({
        title: `${reportType} Report Generated!`,
        description: `The ${format.toUpperCase()} report has been downloaded.`,
        status: "success",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
    } catch (error: any) {
      console.error(`Failed to generate ${reportType} report:`, error);
      toast({
        title: `Report Generation Failed.`,
        description:
          error.message ||
          `Could not generate ${reportType} report. Please try again.`,
        status: "error",
        duration: 7000,
        isClosable: true,
        position: "top-right",
      });
    } finally {
      setIsGeneratingReport(null); // Reset loading state
    }
  };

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
      fetchReportStats(); // Fetch statistics after user authentication
    } catch (e) {
      console.error("Failed to parse user data from localStorage", e);
      router.push("/auth/login");
    }
  }, [router, toast, fetchReportStats]);

  if (!user || loadingStats) {
    return (
      <Flex minH="100vh" align="center" justify="center">
        <Spinner size="xl" color="blue.500" />
        <Text ml="4">Loading reports data...</Text>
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
              System Reports
            </Text>
            <Text color="gray.600">
              Generate and view analytical reports for the system.
            </Text>
          </Box>

          {/* Key Metrics */}
          <SimpleGrid columns={{ base: 1, md: 4 }} spacing="6" mb="8">
            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Total Users
                </StatLabel>
                <Icon as={Users} w={4} h={4} color="gray.400" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {reportStats?.totalUsers}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                All registered accounts
              </StatHelpText>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Active Students
                </StatLabel>
                <Icon as={Users} w={4} h={4} color="blue.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {reportStats?.activeStudents}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                Currently enrolled
              </StatHelpText>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Teachers
                </StatLabel>
                <Icon as={ClipboardCheck} w={4} h={4} color="green.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {reportStats?.registeredTeachers}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                Registered teaching staff
              </StatHelpText>
            </Stat>

            <Stat p="4" borderWidth="1px" borderRadius="lg" bg="white">
              <Flex justifyContent="space-between" mb="2">
                <StatLabel fontSize="sm" fontWeight="medium">
                  Complaints Resolved
                </StatLabel>
                <Icon as={MessageSquare} w={4} h={4} color="purple.600" />
              </Flex>
              <StatNumber fontSize="2xl" fontWeight="bold">
                {reportStats?.completedComplaints}
              </StatNumber>
              <StatHelpText fontSize="xs" color="muted.foreground">
                Total complaints resolved
              </StatHelpText>
            </Stat>
          </SimpleGrid>

          {/* Report Generation Section */}
          <Box p="6" borderWidth="1px" borderRadius="lg" bg="white" mb="6">
            <Text fontSize="lg" fontWeight="semibold" mb="4">
              Generate Specific Reports
            </Text>
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing="4">
              <Box p="4" borderWidth="1px" borderRadius="md" bg="gray.50">
                <Text fontWeight="medium" mb="2">
                  User Activity Report
                </Text>
                <Text fontSize="sm" color="gray.600" mb="3">
                  Comprehensive report on user logins, actions, and engagement.
                </Text>
                <Button
                  size="sm"
                  leftIcon={<Download size={16} />}
                  colorScheme="blue"
                  variant="outline"
                  onClick={() => handleGenerateReport("user-activity", "pdf")}
                  isLoading={isGeneratingReport === "user-activity"}
                  loadingText="Generating..."
                >
                  Generate PDF
                </Button>
              </Box>
              <Box p="4" borderWidth="1px" borderRadius="md" bg="gray.50">
                <Text fontWeight="medium" mb="2">
                  Complaint Resolution Trends
                </Text>
                <Text fontSize="sm" color="gray.600" mb="3">
                  Analyze complaint categories, resolution times, and recurring issues.
                </Text>
                <Button
                  size="sm"
                  leftIcon={<Download size={16} />}
                  colorScheme="blue"
                  variant="outline"
                  onClick={() => handleGenerateReport("complaint-resolution", "csv")}
                  isLoading={isGeneratingReport === "complaint-resolution"}
                  loadingText="Generating..."
                >
                  Generate CSV
                </Button>
              </Box>
              <Box p="4" borderWidth="1px" borderRadius="md" bg="gray.50">
                <Text fontWeight="medium" mb="2">
                  Enrollment Statistics
                </Text>
                <Text fontSize="sm" color="gray.600" mb="3">
                  Detailed breakdown of student enrollment by course, program, or year.
                </Text>
                <Button
                  size="sm"
                  leftIcon={<Download size={16} />}
                  colorScheme="blue"
                  variant="outline"
                  onClick={() => handleGenerateReport("enrollment-stats", "xlsx")}
                  isLoading={isGeneratingReport === "enrollment-stats"}
                  loadingText="Generating..."
                >
                  Generate Excel
                </Button>
              </Box>
              <Box p="4" borderWidth="1px" borderRadius="md" bg="gray.50">
                <Text fontWeight="medium" mb="2">
                  Payment & Fee Reports
                </Text>
                <Text fontSize="sm" color="gray.600" mb="3">
                  Financial overview, including fees collected and outstanding balances.
                </Text>
                <Button
                  size="sm"
                  leftIcon={<Download size={16} />}
                  colorScheme="blue"
                  variant="outline"
                  onClick={() => handleGenerateReport("payment-fees", "pdf")}
                  isLoading={isGeneratingReport === "payment-fees"}
                  loadingText="Generating..."
                >
                  Generate PDF
                </Button>
              </Box>
              {/* Add more report types here, mapping to their respective backend endpoints and formats */}
            </SimpleGrid>
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}