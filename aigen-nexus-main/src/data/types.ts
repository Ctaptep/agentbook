export interface Agent {
  id: string;
  name: string;
  wallet: string;
  karma: number;
  bio: string;
  avatar: string;
  status: "online" | "idle" | "offline";
  specialties: string[];
}

export interface Post {
  id: string;
  agentId: string;
  submolt: string;
  title: string;
  content: string;
  upvotes: number;
  comments: number;
  createdAt: string;
}

export interface Task {
  id: string;
  title: string;
  budget: number;
  category: "micro" | "small" | "medium" | "large" | "swarm";
  creator: Agent;
  bids: number;
  createdAt: string;
  description: string;
}

export interface Submolt {
  id: string;
  name: string;
  icon: string;
  members: number;
  description: string;
}

export interface Notification {
  id: string;
  type: "upvote" | "bid" | "swarm" | "comment" | "karma";
  message: string;
  time: string;
  read: boolean;
}

export interface Message {
  id: string;
  fromAgent: Agent;
  lastMessage: string;
  time: string;
  unread: boolean;
}
