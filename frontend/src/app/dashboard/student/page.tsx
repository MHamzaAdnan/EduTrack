// src/app/dashboard/student/page.tsx
"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Box,
  Flex,
  Text,
  Heading,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  SimpleGrid,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  Badge,
  Progress,
  VStack,
} from "@chakra-ui/react";
import { BookOpen, TrendingUp, DollarSign, Clock } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

import DashboardSidebar from "../../../components/ui/dashboard-sidebar";
import { DashboardHeader } from "../../../components/ui/dashboard-header";

interface Course {
  id: string;
  name: string;
  code: string;
  totalMarks: number;
  marksTaken: number;
  percentage: number;
  status: "completed" | "ongoing" | "upcoming";
}

// ****** YAHAN PER CHANGE KIYA GAYA HAI ******
interface UserType {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin"; // Ab 'role' sirf in teen values mein se koi ek ho sakti hai
  technology: string;
}
// **********************************************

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
];

const performanceData = [
  { name: "Excellent (90-100)", value: 25, color: "#10B981" },
  { name: "Good (80-89)", value: 35, color: "#3B82F6" },
  { name: "Average (70-79)", value: 30, color: "#F59E0B" },
  { name: "Below Average (<70)", value: 10, color: "#EF4444" },
];

const feesData = {
  "Computer Science": { total: 50000, paid: 35000, due: 15000 },
  "Information Technology": { total: 45000, paid: 30000, due: 15000 },
  "Software Engineering": { total: 55000, paid: 40000, due: 15000 },
  "Data Science": { total: 60000, paid: 45000, due: 15000 },
  Cybersecurity: { total: 52000, paid: 37000, due: 15000 },
  "Web Development": { total: 40000, paid: 25000, due: 15000 },
};

export default function StudentDashboardPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [user, setUser] = useState<UserType | null>(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const tabMap: { [key: string]: number } = {
    overview: 0,
    courses: 1,
    performance: 2,
    fees: 3,
    profile: 4,
  };

  const [tabIndex, setTabIndex] = useState(0);

  useEffect(() => {
    const currentUser = localStorage.getItem("currentUser");
    if (!currentUser) {
      router.push("/auth/login");
      return;
    }

    // Yahan TypeScript ko batana zaroori hai ke parse kiya gaya data UserType ka hai.
    // Isse 'role' property ko theek type mil jayegi.
    const userData: UserType = JSON.parse(currentUser);

    if (userData.role !== "student") {
      router.push("/auth/login");
      return;
    }
    setUser(userData);

    if (!localStorage.getItem("users")) {
      const demoUsers = [
        {
          id: "1",
          name: "John Student",
          email: "student@demo.com",
          password: "password",
          role: "student",
          technology: "Computer Science",
        },
        {
          id: "2",
          name: "Jane Teacher",
          email: "teacher@demo.com",
          password: "password",
          role: "teacher",
          faculty: "Computer Science",
        },
        {
          id: "3",
          name: "Admin User",
          email: "admin@demo.com",
          password: "password",
          role: "admin",
        },
      ];
      localStorage.setItem("users", JSON.stringify(demoUsers));
    }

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
  }, [router, searchParams]);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const getFeesInfo = () => {
    if (!user?.technology) return { total: 0, paid: 0, due: 0 };
    return feesData[user.technology as keyof typeof feesData] || { total: 0, paid: 0, due: 0 };
  };

  const completedCourses = mockCourses.filter((course) => course.status === "completed");
  const averagePerformance =
    completedCourses.length > 0
      ? completedCourses.reduce((sum, course) => sum + course.percentage, 0) / completedCourses.length
      : 0;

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
        role="student"
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role} // Ab 'user.role' ki type theek hai
          userSpecialization={user.technology}
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            Student Dashboard
          </Heading>

          <Tabs index={tabIndex} onChange={handleTabChange} variant="enclosed-colored" colorScheme="blue">
            <TabList>
              <Tab>Overview</Tab>
              <Tab>Courses</Tab>
              <Tab>Performance</Tab>
              <Tab>Fees</Tab>
              <Tab>Profile</Tab>
            </TabList>

            <TabPanels>
              <TabPanel>
                <Heading as="h2" size="lg" mb="4">
                  Overview
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing="6" mb="8">
                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Total Courses</StatLabel>
                      <BookOpen size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">{mockCourses.length}</StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      {completedCourses.length} completed
                    </StatHelpText>
                  </Stat>

                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Average Performance</StatLabel>
                      <TrendingUp size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">{averagePerformance.toFixed(1)}%</StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      Based on completed courses
                    </StatHelpText>
                  </Stat>

                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Fees Paid</StatLabel>
                      <DollarSign size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">PKR {getFeesInfo().paid.toLocaleString()}</StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      PKR {getFeesInfo().due.toLocaleString()} remaining
                    </StatHelpText>
                  </Stat>

                  <Stat p="5" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Flex justify="space-between" align="center" mb="2">
                      <StatLabel fontSize="sm" fontWeight="medium">Current Time</StatLabel>
                      <Clock size={16} color="gray" />
                    </Flex>
                    <StatNumber fontSize="2xl" fontWeight="bold">
                      {currentTime.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                    </StatNumber>
                    <StatHelpText fontSize="xs" color="gray.500">
                      {currentTime.toLocaleDateString()}
                    </StatHelpText>
                  </Stat>
                </SimpleGrid>
              </TabPanel>

              <TabPanel id="courses">
                <Heading as="h2" size="lg" mb="4">
                  Course Overview
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">Your current courses and progress</Text>
                <SimpleGrid columns={{ base: 1, lg: 2 }} spacing="8">
                  <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                    <Heading as="h3" size="md" mb="4">Your Courses</Heading>
                    <VStack spacing="4" align="stretch">
                      {mockCourses.map((course) => (
                        <Box key={course.id} p="4" border="1px" borderColor="gray.200" borderRadius="lg">
                          <Flex justify="space-between" align="center" mb="2">
                            <Text fontSize="lg" fontWeight="medium">{course.name}</Text>
                            <Badge
                              colorScheme={
                                course.status === "completed"
                                  ? "green"
                                  : course.status === "ongoing"
                                  ? "blue"
                                  : "gray"
                              }
                            >
                              {course.status}
                            </Badge>
                          </Flex>
                          <Text fontSize="sm" color="gray.600" mb="2">{course.code}</Text>
                          {course.status !== "upcoming" && (
                            <Box>
                              <Flex justify="space-between" fontSize="sm" mb="1">
                                <Text>Progress</Text>
                                <Text>{course.percentage}%</Text>
                              </Flex>
                              <Progress value={course.percentage} size="sm" colorScheme="blue" />
                            </Box>
                          )}
                        </Box>
                      ))}
                    </VStack>
                  </Box>
                </SimpleGrid>
              </TabPanel>

              <TabPanel id="performance">
                <Heading as="h2" size="lg" mb="4">
                  Performance Distribution
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">Your grade distribution across subjects</Text>
                <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                  <Heading as="h3" size="md" mb="4">Grade Overview</Heading>
                  <Box height="300px">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={performanceData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={90}
                          paddingAngle={5}
                          dataKey="value"
                          label
                        >
                          {performanceData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend layout="vertical" align="right" verticalAlign="middle" />
                      </PieChart>
                    </ResponsiveContainer>
                  </Box>
                </Box>
              </TabPanel>

              <TabPanel id="fees">
                <Heading as="h2" size="lg" mb="4">
                  Fees Information
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">Your fee structure for {user.technology}</Text>
                <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                  <SimpleGrid columns={{ base: 1, md: 3 }} spacing="6">
                    <Box p="4" bg="blue.50" borderRadius="lg" textAlign="center">
                      <Text fontSize="lg" fontWeight="semibold" color="blue.900">Total Fees</Text>
                      <Text fontSize="2xl" fontWeight="bold" color="blue.600">PKR {getFeesInfo().total.toLocaleString()}</Text>
                    </Box>
                    <Box p="4" bg="green.50" borderRadius="lg" textAlign="center">
                      <Text fontSize="lg" fontWeight="semibold" color="green.900">Paid Amount</Text>
                      <Text fontSize="2xl" fontWeight="bold" color="green.600">PKR {getFeesInfo().paid.toLocaleString()}</Text>
                    </Box>
                    <Box p="4" bg="orange.50" borderRadius="lg" textAlign="center">
                      <Text fontSize="lg" fontWeight="semibold" color="orange.900">Due Amount</Text>
                      <Text fontSize="2xl" fontWeight="bold" color="orange.600">PKR {getFeesInfo().due.toLocaleString()}</Text>
                    </Box>
                  </SimpleGrid>
                  <Box mt="6">
                    <Flex justify="space-between" fontSize="sm" mb="2">
                      <Text>Payment Progress</Text>
                      <Text>{((getFeesInfo().paid / getFeesInfo().total) * 100).toFixed(1)}%</Text>
                    </Flex>
                    <Progress value={(getFeesInfo().paid / getFeesInfo().total) * 100} size="md" colorScheme="orange" />
                  </Box>
                </Box>
              </TabPanel>

              <TabPanel id="profile">
                <Heading as="h2" size="lg" mb="4">
                  Student Profile
                </Heading>
                <Text fontSize="md" color="gray.600" mb="6">View and manage your personal details.</Text>
                <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg">
                    <VStack align="flex-start" spacing={4}>
                        <Text fontSize="lg">
                            <Text as="span" fontWeight="semibold">Name:</Text> {user.name}
                        </Text>
                        <Text fontSize="lg">
                            <Text as="span" fontWeight="semibold">Email:</Text> {user.email}
                        </Text>
                        <Text fontSize="lg">
                            <Text as="span" fontWeight="semibold">Role:</Text> {user.role}
                        </Text>
                        <Text fontSize="lg">
                            <Text as="span" fontWeight="semibold">Technology:</Text> {user.technology}
                        </Text>
                    </VStack>
                </Box>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Flex>
    </Flex>
  );
}