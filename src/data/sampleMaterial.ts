/**
 * Curated sample study materials for immediate testing and demonstration
 */

export interface SampleTopic {
  id: string;
  title: string;
  category: string;
  estimatedQuestions: number;
  content: string;
}

export const SAMPLE_STUDY_MATERIALS: SampleTopic[] = [
  {
    id: 'cloud-architecture-resilience',
    title: 'Cloud Architecture & Resilience',
    category: 'Cloud Architecture',
    estimatedQuestions: 5,
    content: `Design for Failure : Assume that components can fail and design systems to recover or continue operating.
Loose Coupling : Design components so that changes or failures in one component have minimal impact on others.
Scalability : Design systems to handle changes in workload by increasing or decreasing capacity.
Elasticity: Automatically or dynamically adjust resources to match changing demand.
Automation: Use software and predefined processes to reduce manual tasks and human error.`,
  },
  {
    id: 'cloud-concepts',
    title: 'Cloud concepts',
    category: 'Cloud Architecture',
    estimatedQuestions: 4,
    content: `Automation: Use software and predefined processes to reduce manual tasks and human error.
Infrastructure as Code (IaC): Define and provision infrastructure using machine-readable configuration files or templates.
Horizontal Scaling: Add more instances or machines to distribute a workload.
Vertical Scaling: Increase or decrease the computing capacity of an existing machine.`,
  },
  {
    id: 'biology-cell-energy',
    title: 'Cellular Respiration & ATP Synthesis',
    category: 'Biological Science',
    estimatedQuestions: 8,
    content: `Cellular respiration is a metabolic pathway that breaks down glucose and produces adenosine triphosphate (ATP). The overall chemical process can be divided into four distinct phases: glycolysis, the transition reaction (pyruvate oxidation), the Krebs cycle (citric acid cycle), and oxidative phosphorylation.

Phase 1: Glycolysis
Glycolysis occurs in the cytoplasm of the cell and does not require oxygen (anaerobic). During glycolysis, a single six-carbon glucose molecule is cleaved into two three-carbon pyruvate molecules. This process yields a net gain of 2 ATP molecules and 2 NADH molecules through substrate-level phosphorylation.

Phase 2: Pyruvate Oxidation
Each pyruvate molecule travels from the cytoplasm into the mitochondrial matrix. There, pyruvate is converted into a two-carbon acetyl group coupled to Coenzyme A, forming Acetyl-CoA. This decarboxylation reaction releases carbon dioxide (CO2) and produces 1 NADH per pyruvate (2 NADH per original glucose).

Phase 3: The Krebs Cycle (Citric Acid Cycle)
Acetyl-CoA enters the Krebs cycle in the mitochondrial matrix by combining with oxaloacetate (a 4-carbon molecule) to form citrate (a 6-carbon molecule). Over a cyclical series of enzymatic reactions, two carbons are released as CO2. For each turn of the cycle, 1 ATP (or GTP), 3 NADH, and 1 FADH2 are produced. Because one glucose yields two acetyl-CoA molecules, the cycle completes two full turns per glucose molecule.

Phase 4: Oxidative Phosphorylation
Oxidative phosphorylation occurs along the inner mitochondrial membrane (the cristae). High-energy electrons donated by NADH and FADH2 pass through the electron transport chain (ETC) complexes I through IV. As electrons flow down the electrochemical gradient, protons (H+) are pumped across the inner membrane into the intermembrane space, establishing a proton-motive force. Oxygen serves as the final electron acceptor in the electron transport chain, reacting with protons to form metabolic water (H2O). Finally, ATP synthase harnesses the flow of protons diffusing back into the matrix (chemiosmosis) to phosphorylate ADP into ATP, yielding approximately 26 to 28 ATP molecules.

Key Contrast:
Under anaerobic conditions when oxygen is absent, cells perform fermentation rather than oxidative phosphorylation. Lactic acid fermentation regenerates NAD+ from NADH so glycolysis can continue, but produces no additional ATP beyond the initial 2 ATP from glycolysis.`,
  },
  {
    id: 'cs-distributed-systems',
    title: 'Distributed Systems & The CAP Theorem',
    category: 'Computer Science',
    estimatedQuestions: 6,
    content: `The CAP Theorem, formulated by computer scientist Eric Brewer in 2000 and formally proven by Seth Gilbert and Nancy Lynch in 2002, states that any distributed data store can simultaneously provide at most two of the following three guarantees: Consistency, Availability, and Partition Tolerance.

1. Consistency (C):
Every read receives the most recent write or an error. In a strongly consistent system (linearizability), all nodes in the cluster observe the identical state of data at the same logical moment.

2. Availability (A):
Every non-failing node returns a non-error response for every request, though without guaranteeing that it contains the most recent write.

3. Partition Tolerance (P):
The cluster continues to operate despite an arbitrary number of messages being dropped, delayed, or lost by the network connecting the nodes. Because physical network cables and routers inevitably experience latency or severed connections in real-world infrastructure, Partition Tolerance is non-negotiable in distributed networks.

The Fundamental Trade-off:
When a network partition occurs (P is present), a distributed system must choose between Consistency (CP) and Availability (AP).
- CP Systems (Consistency over Availability): When a network partition happens, nodes in the disconnected minority partition reject write or read requests to prevent split-brain state anomalies. Examples include Google Spanner, Apache ZooKeeper, and etcd.
- AP Systems (Availability over Consistency): When a network partition happens, both separated partitions remain online and accept writes. The partitions temporarily diverge and later reconcile state using conflict resolution algorithms like CRDTs or vector clocks (eventual consistency). Examples include Amazon DynamoDB and Apache Cassandra.

PACELC Theorem Extension:
Daniel Abadi extended the CAP theorem by introducing PACELC: If there is a Partition (P), trade off Availability (A) and Consistency (C); Else (E), trade off Latency (L) and Consistency (C).`,
  },
];
