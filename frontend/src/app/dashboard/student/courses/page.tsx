// src/app/dashboard/student/courses/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Badge,
  Progress,
  VStack,
  Spinner, // Added Spinner for loading state
  Alert, // Added Alert for error state
  AlertIcon,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";

// --- Custom Component Imports ---
// Zaroori hai ke DashboardSidebar aur DashboardHeader mein Chakra UI components use hon.
import DashboardSidebar from "../../../../components/ui/dashboard-sidebar";
import { DashboardHeader } from "../../../../components/ui/dashboard-header";
// --- End Custom Component Imports ---

// UserType Interface (Agar aap isay centralize kar saken to behtar hoga, maslan types/index.ts mein)
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  technology: string; // Student role uses 'technology'
}

// Dummy data for now - will be replaced by MongoDB fetch
interface Course {
  id: string;
  name: string;
  code: string;
  totalMarks: number;
  marksTaken: number;
  percentage: number;
  status: "completed" | "ongoing" | "upcoming";
}

const mockCourses: Course[] = [
  {
    id: "1",
    name: "Data Structures & Algorithms",
    code: "CS301",
    totalMarks: 100,
    marksTaken: 85,
    percentage: 85,
    status: "completed",
  },
  {
    id: "2",
    name: "Web Development",
    code: "CS302",
    totalMarks: 100,
    marksTaken: 78,
    percentage: 78,
    status: "ongoing",
  },
  {
    id: "3",
    name: "Database Management",
    code: "CS303",
    totalMarks: 100,
    marksTaken: 92,
    percentage: 92,
    status: "completed",
  },
  {
    id: "4",
    name: "Machine Learning",
    code: "CS304",
    totalMarks: 100,
    marksTaken: 0,
    percentage: 0,
    status: "upcoming",
  },
  {
    id: "5",
    name: "Operating Systems",
    code: "CS401",
    totalMarks: 100,
    marksTaken: 65,
    percentage: 65,
    status: "ongoing",
  },
];

export default function StudentCoursesPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserType | null>(null); // User state
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false); // Sidebar state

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
    setUser(userData); // Set user data

    const fetchCourses = async () => {
      try {
        setLoading(true);
        // Simulate API call delay
        await new Promise((resolve) => setTimeout(resolve, 1000));
        setCourses(mockCourses); // Replace with actual fetched data from MongoDB Atlas
      } catch (err) {
        setError("Failed to load courses. Please try again later.");
        console.error("Error fetching courses:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchCourses();
  }, [router]);

  if (!user || loading) { // Check user data along with loading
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
        role="student" // Pass the role to the sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          userSpecialization={user.technology} // Student has 'technology'
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1"> {/* This Box contains the actual page content */}
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            My Courses
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Here's an overview of all your enrolled courses and their progress.
          </Text>

          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing="6">
            {courses.length === 0 ? (
              <Text fontSize="md" color="gray.500">No courses found.</Text>
            ) : (
              courses.map((course) => (
                <Box key={course.id} p="5" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
                  <Flex justify="space-between" align="center" mb="3">
                    <Text fontSize="xl" fontWeight="semibold" color="gray.800">
                      {course.name}
                    </Text>
                    <Badge
                      colorScheme={
                        course.status === "completed"
                          ? "green"
                          : course.status === "ongoing"
                          ? "blue"
                          : "gray"
                      }
                      px="3"
                      py="1"
                      borderRadius="full"
                    >
                      {course.status.charAt(0).toUpperCase() + course.status.slice(1)}
                    </Badge>
                  </Flex>
                  <Text fontSize="md" color="gray.600" mb="4">
                    Course Code: <Text as="span" fontWeight="medium">{course.code}</Text>
                  </Text>

                  {course.status !== "upcoming" && (
                    <Box mt="4">
                      <Flex justify="space-between" fontSize="sm" mb="1">
                        <Text fontWeight="medium">Progress</Text>
                        <Text fontWeight="medium">{course.percentage}%</Text>
                      </Flex>
                      <Progress value={course.percentage} size="sm" colorScheme="blue" borderRadius="md" />
                      <Text fontSize="xs" color="gray.500" mt="2">
                        Marks: {course.marksTaken} / {course.totalMarks}
                      </Text>
                    </Box>
                  )}
                  {course.status === "upcoming" && (
                    <Text fontSize="sm" color="gray.500" fontStyle="italic" mt="4">
                      This course has not started yet.
                    </Text>
                  )}
                </Box>
              ))
            )}
          </SimpleGrid>
        </Box>
      </Flex>
    </Flex>
  );
}