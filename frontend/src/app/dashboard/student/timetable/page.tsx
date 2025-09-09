// src/app/dashboard/student/timetable/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  VStack,
  Button,
  Spinner,
  Alert,
  AlertIcon,
  useToast,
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

// TimeSlot Interface
interface TimeSlot {
  time: string;
  subject: string;
  teacher: string;
  room: string;
}

// Timetable Data Interface (mapping day to an array of TimeSlot)
interface TimetableData {
  [day: string]: TimeSlot[];
}

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export default function StudentTimetablePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<UserType | null>(null);
  const [timetable, setTimetable] = useState<TimetableData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>(
    new Date().toLocaleDateString("en-US", { weekday: "long" })
  ); // Set initial selected day to current day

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

    const fetchTimetableData = async () => {
      try {
        setLoading(true);
        setError(null);

        // ****** REAL WORLD SCENARIO: FETCH FROM YOUR API ******
        // const response = await fetch(`/api/student/timetable?userId=${userData.id}`);
        // if (!response.ok) {
        //   throw new Error(`Error: ${response.status} ${response.statusText}`);
        // }
        // const data: TimetableData = await response.json();
        // setTimetable(data);
        // *******************************************************

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay

        const mockTimetable: TimetableData = {
          Monday: [
            { time: "09:00 AM - 10:00 AM", subject: "Programming Fundamentals", teacher: "Dr. Ali Khan", room: "LT-1" },
            { time: "11:00 AM - 12:00 PM", subject: "Calculus I", teacher: "Prof. Sara Ahmed", room: "CR-203" },
            { time: "02:00 PM - 03:00 PM", subject: "Applied Physics", teacher: "Dr. Hassan Raza", room: "Lab B" },
          ],
          Tuesday: [
            { time: "10:00 AM - 11:00 AM", subject: "Object-Oriented Programming", teacher: "Dr. Sania Mirza", room: "LT-2" },
            { time: "01:00 PM - 02:00 PM", subject: "Discrete Mathematics", teacher: "Dr. Usman Tariq", room: "CR-101" },
          ],
          Wednesday: [
            { time: "09:00 AM - 10:00 AM", subject: "Programming Fundamentals", teacher: "Dr. Ali Khan", room: "LT-1" },
            { time: "11:00 AM - 12:00 PM", subject: "Data Structures", teacher: "Ms. Ayesha Khan", room: "CR-205" },
          ],
          Thursday: [
            { time: "10:00 AM - 11:00 AM", subject: "Object-Oriented Programming", teacher: "Dr. Sania Mirza", room: "LT-2" },
            { time: "03:00 PM - 04:00 PM", subject: "Linear Algebra", teacher: "Prof. Sara Ahmed", room: "CR-203" },
          ],
          Friday: [
            { time: "09:00 AM - 10:00 AM", subject: "Data Structures", teacher: "Ms. Ayesha Khan", room: "CR-205" },
            { time: "12:00 PM - 01:00 PM", subject: "Applied Physics", teacher: "Dr. Hassan Raza", room: "Lab B" },
          ],
          Saturday: [], // No classes on Saturday
          Sunday: [],   // No classes on Sunday
        };
        setTimetable(mockTimetable);
        // --- END MOCK DATA ---

      } catch (err: any) {
        setError(err.message || "Failed to load timetable information.");
        console.error("Error fetching timetable:", err);
        toast({
          title: "Error.",
          description: "Failed to load timetable. Please try again.",
          status: "error",
          duration: 5000,
          isClosable: true,
          position: "top-right",
        });
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchTimetableData();
    }
  }, [router, toast]);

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

  const todayClasses = timetable?.[selectedDay] || [];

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
            My Timetable
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Your weekly class schedule for {user.technology} program.
          </Text>

          <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
            <Text fontSize="md" fontWeight="semibold" mb="4">Select Day:</Text>
            <Flex wrap="wrap" gap="2" mb="6" overflowX="auto" pb="2">
              {weekDays.map((day) => (
                <Button
                  key={day}
                  variant={selectedDay === day ? "solid" : "outline"}
                  colorScheme="blue"
                  size="sm"
                  onClick={() => setSelectedDay(day)}
                  minW="80px" // Ensure buttons have a minimum width
                  whiteSpace="nowrap" // Prevent text wrapping
                >
                  {day.substring(0, 3)} {/* Show short day name for compactness */}
                </Button>
              ))}
            </Flex>

            <Heading as="h2" size="lg" mb="4" color="gray.700">
              {selectedDay}'s Schedule
            </Heading>

            {todayClasses.length > 0 ? (
              <VStack spacing="4" align="stretch">
                {todayClasses.map((slot, index) => (
                  <Flex
                    key={index}
                    p="4"
                    borderWidth="1px"
                    borderRadius="lg"
                    bg="blue.50"
                    align={{ base: "flex-start", md: "center" }}
                    justify={{ base: "space-between", md: "flex-start" }}
                    direction={{ base: "column", md: "row" }} // Stack on mobile, row on desktop
                    shadow="sm"
                  >
                    <Box flex="1" mb={{ base: 2, md: 0 }}>
                      <Text fontWeight="bold" fontSize="lg" color="blue.800">
                        {slot.subject}
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {slot.teacher} | {slot.room}
                      </Text>
                    </Box>
                    <Text
                      fontWeight="medium"
                      fontSize="md"
                      color="blue.700"
                      bg="blue.100"
                      px="3"
                      py="1"
                      borderRadius="md"
                      whiteSpace="nowrap"
                    >
                      {slot.time}
                    </Text>
                  </Flex>
                ))}
              </VStack>
            ) : (
              <Text fontSize="md" color="gray.500" py="4" textAlign="center">
                No classes scheduled for {selectedDay}. Enjoy your break!
              </Text>
            )}
          </Box>
        </Box>
      </Flex>
    </Flex>
  );
}