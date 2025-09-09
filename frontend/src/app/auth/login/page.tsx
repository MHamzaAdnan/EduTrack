// D:\ICT_Final\EduTrack\frontend\src\app\auth\login\page.tsx
"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  Box, Flex, Button, FormControl, FormLabel, Input, VStack,
  Heading, Text, useToast, InputGroup, InputRightElement,
  Alert, AlertIcon, AlertDescription, Center, Spinner
} from "@chakra-ui/react";

import { GraduationCap, Eye, EyeOff } from "lucide-react";
import axios from "axios";

export default function LoginPage() {
  const router = useRouter();
  const toast = useToast();
  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError("");

    try {
      const API_URL = "http://localhost:5000/api/auth/login";

      const response = await axios.post(API_URL, {
        email: formData.email,
        password: formData.password,
      });

      const { token, user } = response.data;

      localStorage.setItem("token", token);
      localStorage.setItem("currentUser", JSON.stringify(user));

      console.log("Login successful:", response.data);

      toast({
        title: "Login Successful",
        description: `Welcome, ${user.name}!`,
        status: "success",
        duration: 3000,
        isClosable: true,
        position: "top-right"
      });

      router.push(`/dashboard/${user.role}`);
    } catch (err: any) {
      if (axios.isAxiosError(err) && err.response) {
        const errorMessage = err.response.data.message || "Login failed. Please check your credentials.";
        setError(errorMessage);
        console.error("Backend Login Error:", err.response.data);
      } else {
        const errorMessage = "Login failed. Please check your network connection.";
        setError(errorMessage);
        console.error("Login Error:", err);
      }
      toast({
        title: "Login Failed",
        description: error || "Please check your credentials.",
        status: "error",
        duration: 5000,
        isClosable: true,
        position: "top-right"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Flex
      minH="100vh"
      bgGradient="linear(to-br, blue.50, indigo.100)"
      align="center"
      justify="center"
      p={4}
    >
      <Box
        w="full" maxW="md" bg="white" rounded="lg" shadow="xl" p={8}
      >
        <VStack spacing={4} mb={6} textAlign="center">
          <Center>
            <GraduationCap size={48} color="blue.600" />
          </Center>
          <Heading as="h2" size="xl">Welcome Back</Heading>
          <Text color="gray.600">Sign in to your EduTrack account</Text>
        </VStack>

        <form onSubmit={handleSubmit}>
          <VStack spacing={4}>
            {error && (
              <Alert status="error">
                <AlertIcon />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <FormControl id="email">
              <FormLabel>Email</FormLabel>
              <Input
                type="email"
                placeholder="Enter your email"
                value={formData.email}
                onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                required
              />
            </FormControl>

            <FormControl id="password">
              <FormLabel>Password</FormLabel>
              <InputGroup>
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                  required
                />
                <InputRightElement width="4.5rem">
                  <Button
                    h="1.75rem" size="sm" onClick={() => setShowPassword(!showPassword)} variant="ghost"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </Button>
                </InputRightElement>
              </InputGroup>
            </FormControl>

            <Button type="submit" colorScheme="blue" isLoading={isLoading} loadingText="Signing in..." w="full">
              Sign In
            </Button>
          </VStack>
        </form>

        <Text mt={6} textAlign="center" fontSize="sm" color="gray.600">
          {"Don't have an account? "}
          <Link href="/auth/register" passHref>
            <Text as="span" color="blue.600" _hover={{ textDecoration: "underline" }} cursor="pointer">
              Register here
            </Text>
          </Link>
        </Text>
      </Box>
    </Flex>
  );
}