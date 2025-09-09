// src/app/dashboard/teacher/attendance/page.tsx
"use client";

import { useEffect, useState } from "react";
import {
  Box,
  Flex,
  Text,
  Heading,
  SimpleGrid,
  Select,
  Button,
  Spinner,
  Alert,
  AlertIcon,
  useToast,
  VStack,
  HStack,
  Checkbox,
  CheckboxGroup,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Input,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react"; // Import Save icon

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
  faculty?: string; // Teacher role uses 'faculty'
}

// Course/Class Interface (for teacher's assigned classes)
interface TeacherClass {
  id: string;
  name: string;
  code: string;
  students: StudentForAttendance[]; // List of students in this class
}

// Student Interface for Attendance
interface StudentForAttendance {
  id: string;
  name: string;
  rollNumber: string;
}

// Attendance Record Interface
interface AttendanceRecord {
  studentId: string;
  status: "Present" | "Absent" | "Leave";
}

export default function TeacherAttendancePage() {
  const router = useRouter();
  const toast = useToast();
  const [user, setUser] = useState<UserType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const [assignedClasses, setAssignedClasses] = useState<TeacherClass[]>([]);
  const [selectedClassId, setSelectedClassId] = useState<string>("");
  const [currentStudents, setCurrentStudents] = useState<StudentForAttendance[]>([]);
  const [attendanceDate, setAttendanceDate] = useState<string>(new Date().toISOString().split('T')[0]); // Default to today
  const [attendanceStatuses, setAttendanceStatuses] = useState<{ [studentId: string]: "Present" | "Absent" | "Leave" }>({});
  const [isSaving, setIsSaving] = useState(false);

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

    const fetchTeacherData = async () => {
      try {
        setLoading(true);
        setError(null);

        // ****** REAL WORLD SCENARIO: FETCH FROM YOUR API ******
        // const response = await fetch(`/api/teacher/classes?teacherId=${userData.id}`);
        // if (!response.ok) {
        //   throw new Error(`Error: ${response.status} ${response.statusText}`);
        // }
        // const data: TeacherClass[] = await response.json();
        // setAssignedClasses(data);
        // if (data.length > 0) {
        //   setSelectedClassId(data[0].id); // Select first class by default
        //   setCurrentStudents(data[0].students);
        //   // Initialize attendance statuses for the selected class
        //   const initialStatuses: { [studentId: string]: "Present" | "Absent" | "Leave" } = {};
        //   data[0].students.forEach(s => { initialStatuses[s.id] = "Present"; }); // Default to present
        //   setAttendanceStatuses(initialStatuses);
        // }
        // *******************************************************

        // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
        await new Promise((resolve) => setTimeout(resolve, 1000)); // Simulate network delay

        const mockTeacherClasses: TeacherClass[] = [
          {
            id: "cls-webdev-101",
            name: "Web Development 101",
            code: "WD101",
            students: [
              { id: "std-001", name: "Ahmed Ali", rollNumber: "ST-2023-001" },
              { id: "std-002", name: "Fatima Khan", rollNumber: "ST-2023-002" },
              { id: "std-003", name: "Usman Raza", rollNumber: "ST-2023-003" },
              { id: "std-004", name: "Aisha Bibi", rollNumber: "ST-2023-004" },
              { id: "std-005", name: "Zainab Malik", rollNumber: "ST-2023-005" },
            ],
          },
          {
            id: "cls-dsa-201",
            name: "Data Structures & Algorithms",
            code: "DSA201",
            students: [
              { id: "std-006", name: "Bilal Tariq", rollNumber: "ST-2023-006" },
              { id: "std-007", name: "Sana Akram", rollNumber: "ST-2023-007" },
              { id: "std-008", name: "Hamza Iqbal", rollNumber: "ST-2023-008" },
            ],
          },
        ];
        setAssignedClasses(mockTeacherClasses);

        if (mockTeacherClasses.length > 0) {
          const defaultClass = mockTeacherClasses[0];
          setSelectedClassId(defaultClass.id);
          setCurrentStudents(defaultClass.students);
          const initialStatuses: { [studentId: string]: "Present" | "Absent" | "Leave" } = {};
          defaultClass.students.forEach(s => { initialStatuses[s.id] = "Present"; });
          setAttendanceStatuses(initialStatuses);
        }
        // --- END MOCK DATA ---

      } catch (err: any) {
        setError(err.message || "Failed to load teacher data.");
        console.error("Error fetching teacher classes:", err);
      } finally {
        setLoading(false);
      }
    };

    if (userData) {
      fetchTeacherData();
    }
  }, [router]);

  const handleClassChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const classId = event.target.value;
    setSelectedClassId(classId);
    const selectedClass = assignedClasses.find(cls => cls.id === classId);
    if (selectedClass) {
      setCurrentStudents(selectedClass.students);
      // Reset attendance statuses for the new class
      const initialStatuses: { [studentId: string]: "Present" | "Absent" | "Leave" } = {};
      selectedClass.students.forEach(s => { initialStatuses[s.id] = "Present"; });
      setAttendanceStatuses(initialStatuses);
    } else {
      setCurrentStudents([]);
      setAttendanceStatuses({});
    }
  };

  const handleAttendanceChange = (studentId: string, status: "Present" | "Absent" | "Leave") => {
    setAttendanceStatuses(prev => ({
      ...prev,
      [studentId]: status,
    }));
  };

  const handleSubmitAttendance = async () => {
    if (!selectedClassId || !attendanceDate || currentStudents.length === 0) {
      toast({
        title: "Missing Information.",
        description: "Please select a class and date, and ensure there are students.",
        status: "warning",
        duration: 3000,
        isClosable: true,
        position: "top-right",
      });
      return;
    }

    setIsSaving(true);
    setError(null);

    const attendanceRecords: AttendanceRecord[] = currentStudents.map(student => ({
      studentId: student.id,
      status: attendanceStatuses[student.id] || "Absent", // Default to Absent if not set
    }));

    try {
      // ****** REAL WORLD SCENARIO: SEND TO YOUR API ******
      // const response = await fetch('/api/teacher/submit-attendance', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({
      //     classId: selectedClassId,
      //     date: attendanceDate,
      //     teacherId: user?.id,
      //     records: attendanceRecords,
      //   }),
      // });
      // if (!response.ok) {
      //   throw new Error(`Error: ${response.status} ${response.statusText}`);
      // }
      // const result = await response.json();
      // ***************************************************

      // --- MOCK DATA FOR DEMONSTRATION (REMOVE AFTER API INTEGRATION) ---
      await new Promise((resolve) => setTimeout(resolve, 1500)); // Simulate network delay
      console.log("Submitting attendance for class:", selectedClassId, "on", attendanceDate, "Records:", attendanceRecords);
      // --- END MOCK DATA ---

      toast({
        title: "Attendance Saved.",
        description: "Attendance for the selected class has been recorded successfully.",
        status: "success",
        duration: 4000,
        isClosable: true,
        position: "top-right",
      });
    } catch (err: any) {
      setError(err.message || "Failed to save attendance.");
      toast({
        title: "Error.",
        description: err.message || "Failed to save attendance. Please try again.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right",
      });
      console.error("Error submitting attendance:", err);
    } finally {
      setIsSaving(false);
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
        role="teacher" // Role set to teacher
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        onToggle={() => setSidebarOpen(!sidebarOpen)}
      />

      <Flex direction="column" flex="1" overflowY="auto">
        <DashboardHeader
          userName={user.name}
          userRole={user.role}
          userSpecialization={user.faculty} // Assuming teacher has 'faculty'
          onMenuToggle={() => setSidebarOpen(!sidebarOpen)}
        />

        <Box p="6" flex="1">
          <Heading as="h1" size="xl" mb="6" color="gray.800">
            Mark Attendance
          </Heading>
          <Text fontSize="lg" color="gray.600" mb="8">
            Select a class and date to mark student attendance.
          </Text>

          <VStack spacing="6" align="stretch">
            {/* Class Selection & Date */}
            <SimpleGrid columns={{ base: 1, md: 2 }} spacing="6">
              <Box>
                <Text mb="2" fontWeight="semibold">Select Class:</Text>
                <Select
                  placeholder="Select class"
                  value={selectedClassId}
                  onChange={handleClassChange}
                  size="md"
                  bg="white"
                >
                  {assignedClasses.map((cls) => (
                    <option key={cls.id} value={cls.id}>
                      {cls.name} ({cls.code})
                    </option>
                  ))}
                </Select>
              </Box>
              <Box>
                <Text mb="2" fontWeight="semibold">Attendance Date:</Text>
                <Input
                  type="date"
                  value={attendanceDate}
                  onChange={(e) => setAttendanceDate(e.target.value)}
                  size="md"
                  bg="white"
                />
              </Box>
            </SimpleGrid>

            {/* Attendance Marking Table */}
            {selectedClassId && currentStudents.length > 0 ? (
              <Box shadow="md" borderWidth="1px" borderRadius="lg" bg="white" p="6">
                <Heading as="h2" size="md" mb="4">Students in {assignedClasses.find(cls => cls.id === selectedClassId)?.name}</Heading>
                <TableContainer>
                  <Table variant="simple" size="md">
                    <Thead>
                      <Tr>
                        <Th>Roll Number</Th>
                        <Th>Student Name</Th>
                        <Th textAlign="center">Status</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {currentStudents.map((student) => (
                        <Tr key={student.id}>
                          <Td>{student.rollNumber}</Td>
                          <Td>{student.name}</Td>
                          <Td>
                            <HStack spacing={{ base: 2, md: 4 }} justify="center">
                              <Button
                                size="sm"
                                colorScheme={attendanceStatuses[student.id] === "Present" ? "green" : "gray"}
                                onClick={() => handleAttendanceChange(student.id, "Present")}
                              >
                                Present
                              </Button>
                              <Button
                                size="sm"
                                colorScheme={attendanceStatuses[student.id] === "Absent" ? "red" : "gray"}
                                onClick={() => handleAttendanceChange(student.id, "Absent")}
                              >
                                Absent
                              </Button>
                              <Button
                                size="sm"
                                colorScheme={attendanceStatuses[student.id] === "Leave" ? "orange" : "gray"}
                                onClick={() => handleAttendanceChange(student.id, "Leave")}
                              >
                                Leave
                              </Button>
                            </HStack>
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>

                <Flex justify="flex-end" mt="6">
                  <Button
                    colorScheme="blue"
                    size="lg"
                    leftIcon={<Save size={20} />}
                    onClick={handleSubmitAttendance}
                    isLoading={isSaving}
                    loadingText="Saving"
                  >
                    Save Attendance
                  </Button>
                </Flex>
              </Box>
            ) : (
              <Box p="6" shadow="md" borderWidth="1px" borderRadius="lg" bg="white">
                <Text fontSize="md" color="gray.500" textAlign="center">
                  Please select a class to view and mark attendance.
                </Text>
              </Box>
            )}
          </VStack>
        </Box>
      </Flex>
    </Flex>
  );
}