// src/app/dashboard/teacher/page.tsx
"use client";

import { useEffect, useState, ChangeEvent } from "react";
import { useRouter } from "next/navigation";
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
  Badge,
  Input,
  Button,
  VStack,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  useToast, // For showing save messages
} from "@chakra-ui/react";
import { Calendar, Clock, Users, CheckCircle, XCircle, Edit, Save } from "lucide-react"; // Save icon added

// --- Custom Component Imports (Chakra UI is directly imported, these are your custom ones) ---
import DashboardSidebar from "../../../components/ui/dashboard-sidebar"; // Adjusted path
import { DashboardHeader } from "../../../components/ui/dashboard-header"; // Adjusted path
// --- End Custom Component Imports ---

// UserType Interface
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin";
  faculty: string; // Teacher role uses 'faculty'
}

interface TimeSlot {
  time: string;
  subject: string;
  class: string;
  room: string;
}

interface Student {
  id: string;
  name: string;
  rollNumber: string;
  present: boolean;
}

const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const timeSlots = [ // This is not used in the current UI, but kept for reference
  "8:30 AM - 9:30 AM",
  "9:30 AM - 10:30 AM",
  "10:30 AM - 11:30 AM",
  "11:30 AM - 12:30 PM",
  "12:30 PM - 1:30 PM",
  "1:30 PM - 2:30 PM",
  "2:30 PM - 3:30 PM",
  "3:30 PM - 4:30 PM",
  "4:30 PM - 5:30 PM",
];

const mockTimetable: Record<string, TimeSlot[]> = {
  Monday: [
    { time: "8:30 AM - 9:30 AM", subject: "Data Structures", class: "CS-3A", room: "Room 101" },
    { time: "9:30 AM - 10:30 AM", subject: "Algorithms", class: "CS-3B", room: "Room 102" },
    { time: "11:30 AM - 12:30 PM", subject: "Database Systems", class: "CS-2A", room: "Room 103" },
    { time: "2:30 PM - 3:30 PM", subject: "Web Development", class: "CS-2B", room: "Lab 1" },
  ],
  Tuesday: [
    { time: "8:30 AM - 9:30 AM", subject: "Algorithms", class: "CS-3A", room: "Room 101" },
    { time: "10:30 AM - 11:30 AM", subject: "Data Structures", class: "CS-3B", room: "Room 102" },
    { time: "1:30 PM - 2:30 PM", subject: "Database Systems", class: "CS-2A", room: "Room 103" },
    { time: "3:30 PM - 4:30 PM", subject: "Web Development", class: "CS-2B", room: "Lab 1" },
  ],
  Wednesday: [
    { time: "9:30 AM - 10:30 AM", subject: "Data Structures", class: "CS-3A", room: "Room 101" },
    { time: "11:30 AM - 12:30 PM", subject: "Algorithms", class: "CS-3B", room: "Room 102" },
    { time: "2:30 PM - 3:30 PM", subject: "Database Systems", class: "CS-2A", room: "Room 103" },
    { time: "4:30 PM - 5:30 PM", subject: "Web Development", class: "CS-2B", room: "Lab 1" },
  ],
  Thursday: [
    { time: "8:30 AM - 9:30 AM", subject: "Web Development", class: "CS-2B", room: "Lab 1" },
    { time: "10:30 AM - 11:30 AM", subject: "Database Systems", class: "CS-2A", room: "Room 103" },
    { time: "1:30 PM - 2:30 PM", subject: "Data Structures", class: "CS-3A", room: "Room 101" },
    { time: "3:30 PM - 4:30 PM", subject: "Algorithms", class: "CS-3B", room: "Room 102" },
  ],
  Friday: [
    { time: "9:30 AM - 10:30 AM", subject: "Database Systems", class: "CS-2A", room: "Room 103" },
    { time: "11:30 AM - 12:30 PM", subject: "Web Development", class: "CS-2B", room: "Lab 1" },
    { time: "2:30 PM - 3:30 PM", subject: "Algorithms", class: "CS-3B", room: "Room 102" },
    { time: "4:30 PM - 5:30 PM", subject: "Data Structures", class: "CS-3A", room: "Room 101" },
  ],
};

const mockStudents: Student[] = [
  { id: "1", name: "Alice Johnson", rollNumber: "CS001", present: true },
  { id: "2", name: "Bob Smith", rollNumber: "CS002", present: false },
  { id: "3", name: "Charlie Brown", rollNumber: "CS003", present: true },
  { id: "4", name: "Diana Prince", rollNumber: "CS004", present: true },
  { id: "5", name: "Edward Norton", rollNumber: "CS005", present: false },
  { id: "6", name: "Fiona Green", rollNumber: "CS006", present: true },
];

export default function TeacherDashboardPage() {
  const router = useRouter();
  const toast = useToast(); // Initialize useToast
  const [user, setUser] = useState<UserType | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date()); // Changed to currentTime for consistency
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState("Monday");
  const [students, setStudents] = useState<Student[]>(mockStudents);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileData, setProfileData] = useState({ name: "", email: "", faculty: "" });

  const tabMap: { [key: string]: number } = {
    overview: 0,
    timetable: 1,
    profile: 3,
  };

  const [tabIndex, setTabIndex] = useState(0);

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
    setProfileData({
      name: userData.name,
      email: userData.email,
      faculty: userData.faculty,
    });

    // Handle hash change for tabs
    const hash = window.location.hash.replace("#", "");
    if (hash && tabMap.hasOwnProperty(hash)) {
      setTabIndex(tabMap[hash]);
    } else {
      setTabIndex(0);
    }

    const handleHashChange = () => {
      const currentHash = window.location.hash.replace("#", "");
      if (currentHash && tabMap.hasOwnProperty(currentHash)) {
        setTabIndex(tabMap[currentHash]);
      } else {
        setTabIndex(0);
      }
    };
    window.addEventListener("hashchange", handleHashChange);
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, [router]); // Removed searchParams as it's not directly used for tabs here

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("currentUser");
    router.push("/");
  };


  const saveProfile = () => {
    if (user) {
      const updatedUser = { ...user, ...profileData };
      localStorage.setItem("currentUser", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setEditingProfile(false);
      toast({
        title: "Profile updated.",
        description: "Your profile information has been saved.",
        status: "success",
        duration: 3000,
        isClosable: true,
      });
    }
  };

  const getCurrentDaySchedule = () => {
    const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
    return mockTimetable[today] || [];
  };

  const presentCount = students.filter((s) => s.present).length;

  if (!user) {
    return (
      <Flex minH="100vh" align="center" justify="center" bg="gray.50">
        <Box className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></Box>
      </Flex>
    );
  }

  const handleTabChange = (index: number) => {
    const hash = Object.keys(tabMap).find((key) => tabMap[key] === index);
    if (hash) {
      window.location.hash = hash;
    }
    setTabIndex(index);
  };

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
          userSpecialization={user.faculty} // Teacher uses faculty
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            Teacher Dashboard
          </Heading>

          <Tabs index={tabIndex} onChange={handleTabChange} variant="enclosed-colored" colorScheme="blue">
            <TabList>
              <Tab>Overview</Tab>
              <Tab>Timetable</Tab>
              <Tab>Profile</Tab>
            </TabList>

            <TabPanels>
              {/* Overview Section */}
              <TabPanel>
                <Heading as="h2" size="lg" mb="4">
                  Overview
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing="6" mb="8">
                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Today's Classes</StatLabel>
                      <Calendar size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">{getCurrentDaySchedule().length}</StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      Scheduled for today
                    </StatHelpText>
                  </Stat>

                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Total Students</StatLabel>
                      <Users size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">{students.length}</StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      In current class
                    </StatHelpText>
                  </Stat>

                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Current Time</StatLabel>
                      <Clock size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">
                      {currentTime.toLocaleTimeString("en-US", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">{currentTime.toLocaleDateString()}</StatHelpText>
                  </Stat>
                </SimpleGrid>
              </TabPanel>

              {/* Timetable Section */}
              <TabPanel id="timetable">
                <Heading as="h2" size="lg" mb="4">
                  Weekly Timetable
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">Your teaching schedule for the week</Text>
                <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                  <Flex wrap="wrap" gap="2" pb="2" overflowX="auto">
                    {weekDays.map((day) => (
                      <Button
                        key={day}
                        variant={selectedDay === day ? "solid" : "outline"}
                        colorScheme="blue"
                        size="sm"
                        onClick={() => setSelectedDay(day)}
                        whiteSpace="nowrap"
                      >
                        {day}
                      </Button>
                    ))}
                  </Flex>
                  <VStack spacing="2" mt="4" maxH="64" overflowY="auto" pr="2">
                    {mockTimetable[selectedDay]?.map((slot, index) => (
                      <Flex key={index} align="center" justify="space-between" p="3" borderWidth="1px" borderRadius="lg" bg="white" w="100%">
                        <Box>
                          <Text fontWeight="medium" color="gray.900">{slot.subject}</Text>
                          <Text fontSize="sm" color="gray.600">
                            {slot.class} - {slot.room}
                          </Text>
                        </Box>
                        <Badge colorScheme="purple">{slot.time}</Badge>
                      </Flex>
                    )) || <Text textAlign="center" color="gray.500" py="4">No classes scheduled for {selectedDay}</Text>}
                  </VStack>
                </Box>
              </TabPanel>

              {/* Profile Section */}
              <TabPanel id="profile">
                <Heading as="h2" size="lg" mb="4">
                  Profile Information
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">Manage your personal details</Text>
                <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                  <Flex justify="flex-end" mb="4">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingProfile(!editingProfile)}
                      leftIcon={<Edit size={16} />}
                    >
                      {editingProfile ? "Cancel" : "Edit"}
                    </Button>
                  </Flex>

                  {editingProfile ? (
                    <SimpleGrid columns={{ base: 1, md: 2 }} spacing="4">
                      <Box>
                        <Text mb="1" fontSize="sm" fontWeight="medium">Full Name</Text>
                        <Input
                          id="name"
                          value={profileData.name}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            setProfileData((prev) => ({ ...prev, name: e.target.value }))
                          }
                        />
                      </Box>
                      <Box>
                        <Text mb="1" fontSize="sm" fontWeight="medium">Email</Text>
                        <Input
                          id="email"
                          type="email"
                          value={profileData.email}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            setProfileData((prev) => ({ ...prev, email: e.target.value }))
                          }
                        />
                      </Box>
                      <Box>
                        <Text mb="1" fontSize="sm" fontWeight="medium">Faculty/Subject</Text>
                        <Input
                          id="faculty"
                          value={profileData.faculty}
                          onChange={(e: ChangeEvent<HTMLInputElement>) =>
                            setProfileData((prev) => ({ ...prev, faculty: e.target.value }))
                          }
                        />
                      </Box>
                      <Flex align="flex-end">
                        <Button onClick={saveProfile} colorScheme="blue" width="full" leftIcon={<Save size={16} />}>
                          Save Changes
                        </Button>
                      </Flex>
                    </SimpleGrid>
                  ) : (
                    <SimpleGrid columns={{ base: 1, md: 3 }} spacing="6">
                      <Box p="4" bg="blue.50" borderRadius="lg" textAlign="center">
                        <Text fontSize="lg" fontWeight="semibold" color="blue.900">Name</Text>
                        <Text fontSize="md" color="blue.600">{user.name}</Text>
                      </Box>
                      <Box p="4" bg="green.50" borderRadius="lg" textAlign="center">
                        <Text fontSize="lg" fontWeight="semibold" color="green.900">Email</Text>
                        <Text fontSize="md" color="green.600">{user.email}</Text>
                      </Box>
                      <Box p="4" bg="purple.50" borderRadius="lg" textAlign="center">
                        <Text fontSize="lg" fontWeight="semibold" color="purple.900">Faculty</Text>
                        <Text fontSize="md" color="purple.600">{user.faculty}</Text>
                      </Box>
                    </SimpleGrid>
                  )}
                </Box>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Flex>
    </Flex>
  );
}