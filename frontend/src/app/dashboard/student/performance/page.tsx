// src/app/dashboard/student/performance/page.tsx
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
  StatHelpText,
  Spinner,
  Alert,
  AlertIcon,
  VStack,
  useColorModeValue,
  useBreakpointValue, // Import useBreakpointValue for responsive radius
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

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

// Performance Data Interface for Recharts Pie Chart
interface PerformanceData {
  name: string;
  value: number;
  color: string;
}

// Course interface for calculating average performance
interface Course {
  id: string;
  name: string;
  percentage: number;
  status: "completed" | "ongoing" | "upcoming";
}

export default function StudentPerformancePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null);
  const [performanceMetrics, setPerformanceMetrics] = useState<{
    averagePercentage: number;
    totalCompletedCourses: number;
    gradeDistribution: PerformanceData[];
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Colors for the Pie Chart, can be customized or fetched from theme
  const pieChartColors = ["#10B981", "#3B82F6", "#F59E0B", "#EF4444"]; // Green, Blue, Amber, Red
  const chartTextColor = useColorModeValue("gray.700", "gray.100"); // Text color for chart elements

  // Use useBreakpointValue for responsive inner and outer radius
  const innerRadius = useBreakpointValue({ base: 40, md: 60 });
  const outerRadius = useBreakpointValue({ base: 70, md: 90 });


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

    const fetchPerformanceData = async () => {
      try {
        setLoading(true);
        setError(null);

        // ****** REAL WORLD SCENARIO: FETCH FROM YOUR API ******
        // const response = await fetch(`/api/student/performance?userId=${userData.id}`);
        // if (!response.ok) {
        //   throw new Error(`Error: ${response.status} ${response.statusText}`);
        // }
        // const data: { courses: Course[] } = await response.json();
        // *******************************************************

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay

        const mockCourses: Course[] = [
          { id: "1", name: "Data Structures & Algorithms", percentage: 85, status: "completed" },
          { id: "2", name: "Web Development", percentage: 78, status: "ongoing" },
          { id: "3", name: "Database Management", percentage: 92, status: "completed" },
          { id: "4", name: "Machine Learning", percentage: 68, status: "completed" }, // Added for "Below Average"
          { id: "5", name: "Operating Systems", percentage: 75, status: "completed" }, // Added for "Average"
          { id: "6", name: "Artificial Intelligence", percentage: 95, status: "completed" }, // Added for "Excellent"
        ];
        const data = { courses: mockCourses };
        // --- END MOCK DATA ---

        const completedCourses = data.courses.filter((course) => course.status === "completed");

        const averagePercentage =
          completedCourses.length > 0
            ? completedCourses.reduce((sum, course) => sum + course.percentage, 0) / completedCourses.length
            : 0;

        // Calculate grade distribution
        const excellent = completedCourses.filter(c => c.percentage >= 90).length;
        const good = completedCourses.filter(c => c.percentage >= 80 && c.percentage < 90).length;
        const average = completedCourses.filter(c => c.percentage >= 70 && c.percentage < 80).length;
        const belowAverage = completedCourses.filter(c => c.percentage < 70).length;

        // Ensure total is not zero to avoid division by zero in pie chart
        const totalGrades = excellent + good + average + belowAverage;

        const gradeDistribution: PerformanceData[] = [
          { name: "Excellent (90-100%)", value: totalGrades > 0 ? (excellent / totalGrades) * 100 : 0, color: pieChartColors[0] },
          { name: "Good (80-89%)", value: totalGrades > 0 ? (good / totalGrades) * 100 : 0, color: pieChartColors[1] },
          { name: "Average (70-79%)", value: totalGrades > 0 ? (average / totalGrades) * 100 : 0, color: pieChartColors[2] },
          { name: "Below Average (<70%)", value: totalGrades > 0 ? (belowAverage / totalGrades) * 100 : 0, color: pieChartColors[3] },
        ].filter(data => data.value > 0); // Filter out categories with 0% to avoid clutter in chart

        setPerformanceMetrics({
          averagePercentage,
          totalCompletedCourses: completedCourses.length,
          gradeDistribution,
        });

      } catch (err: any) {
        setError(err.message || "Failed to load performance data.");
        console.error("Error fetching performance:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchPerformanceData();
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
            My Performance
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Detailed insights into your academic performance.
          </Text>

          {performanceMetrics ? (
            <SimpleGrid columns={{ base: 1, lg: 2 }} spacing="6">
              {/* Performance Summary Stats */}
              <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
                <Heading as="h2" size="md" mb="4">Performance Summary</Heading>
                <VStack spacing="4" align="stretch">
                  <Stat>
                    <StatLabel>Average Percentage (Completed Courses)</StatLabel>
                    <StatNumber fontSize="3xl" color="blue.600">{performanceMetrics.averagePercentage.toFixed(1)}%</StatNumber>
                    <StatHelpText>Across all completed courses.</StatHelpText>
                  </Stat>
                  <Stat>
                    <StatLabel>Total Completed Courses</StatLabel>
                    <StatNumber fontSize="3xl" color="green.600">{performanceMetrics.totalCompletedCourses}</StatNumber>
                    <StatHelpText>Total courses finished successfully.</StatHelpText>
                  </Stat>
                </VStack>
              </Box>

              {/* Grade Distribution Chart */}
              <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
                <Heading as="h2" size="md" mb="4">Grade Distribution</Heading>
                <Text fontSize="sm" color="gray.600" mb="4">Breakdown of your grades by performance categories.</Text>
                <Box height={{ base: "300px", md: "400px" }} width="100%">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={performanceMetrics.gradeDistribution}
                        cx="50%"
                        cy="50%"
                        innerRadius={innerRadius} // Use the numeric value from useBreakpointValue
                        outerRadius={outerRadius} // Use the numeric value from useBreakpointValue
                        paddingAngle={5}
                        dataKey="value"
                        labelLine={false}
                        label={({ name, percent }) => `${name} ${((percent || 0) * 100).toFixed(0)}%`}
                      >
                        {performanceMetrics.gradeDistribution.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => `${value.toFixed(1)}%`} />
                      <Legend
                        layout="vertical"
                        verticalAlign="middle"
                        align="right"
                        wrapperStyle={{ fontSize: "14px", color: chartTextColor }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              </Box>
            </SimpleGrid>
          ) : (
            <Text fontSize="md" color="gray.500">No performance data available.</Text>
          )}
        </Box>
      </Flex>
    </Flex>
  );
}