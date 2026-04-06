const AWS_SVC = "https://cdn.jsdelivr.net/npm/aws-icons@3.3.0/icons/architecture-service";
const AWS_RES = "https://cdn.jsdelivr.net/npm/aws-icons@3.3.0/icons/resource";
const SI = "https://cdn.simpleicons.org";

export const AWS_ICONS = {
  cognito:       `${AWS_SVC}/AmazonCognito.svg`,
  cloudtrail:    `${AWS_SVC}/AWSCloudTrail.svg`,
  user:          `${AWS_RES}/User.svg`,
  alb:           `${AWS_SVC}/ElasticLoadBalancing.svg`,
  fargate:       `${AWS_SVC}/AWSFargate.svg`,
  bedrock:       `${AWS_SVC}/AmazonBedrock.svg`,
  s3:            `${AWS_SVC}/AmazonSimpleStorageService.svg`,
  sqs:           `${AWS_SVC}/AmazonSimpleQueueService.svg`,
  ec2:           `${AWS_SVC}/AmazonEC2.svg`,
  lambda:        `${AWS_SVC}/AWSLambda.svg`,
  rds:           `${AWS_SVC}/AmazonRDS.svg`,
  gemini:        `${SI}/googlegemini/4285F4`,
} as const;

export const AWS_COLORS = {
  compute:  "bg-orange-500",
  storage:  "bg-green-600",
  database: "bg-blue-600",
  network:  "bg-purple-600",
  security: "bg-red-500",
  external: "bg-blue-400",
  user:     "bg-gray-700",
  llm:      "bg-indigo-600",
} as const;
